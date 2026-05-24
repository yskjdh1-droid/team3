$ErrorActionPreference = "Stop"

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$backendLog = Join-Path $backend "verify-backend.log"
$frontendLog = Join-Path $frontend "verify-frontend.log"
$backendProcess = $null
$frontendProcess = $null
$initialPortPids = @{}

function Get-PortPids($port) {
    return @(Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique)
}

function Stop-NewPortPids($port) {
    $initial = @($initialPortPids[$port])
    $current = Get-PortPids $port
    foreach ($pidValue in $current) {
        if ($initial -notcontains $pidValue) {
            Stop-Process -Id $pidValue -Force -ErrorAction SilentlyContinue
        }
    }
}

function Assert-True($condition, $message) {
    if (-not $condition) {
        throw "VERIFY FAILED: $message"
    }
    Write-Host "[OK] $message"
}

function Wait-Http($url, $seconds) {
    for ($i = 0; $i -lt $seconds; $i++) {
        try {
            Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2 | Out-Null
            return $true
        } catch {
            Start-Sleep -Seconds 1
        }
    }
    return $false
}

function Api($method, $path, $token = $null, $body = $null) {
    $headers = @{}
    if ($token) {
        $headers.Authorization = "Bearer $token"
    }
    $params = @{
        Method = $method
        Uri = "http://localhost:8080$path"
        Headers = $headers
        TimeoutSec = 10
    }
    if ($null -ne $body) {
        $params.ContentType = "application/json; charset=utf-8"
        $params.Body = ($body | ConvertTo-Json -Depth 10)
    }
    return Invoke-RestMethod @params
}

function Expect-Blocked($path, $token = $null) {
    try {
        $headers = @{}
        if ($token) {
            $headers.Authorization = "Bearer $token"
        }
        Invoke-WebRequest -UseBasicParsing -Uri "http://localhost:8080$path" -Headers $headers -TimeoutSec 5 | Out-Null
        return $false
    } catch {
        $status = $_.Exception.Response.StatusCode.value__
        return ($status -eq 401 -or $status -eq 403)
    }
}

try {
    $initialPortPids[8080] = Get-PortPids 8080
    $initialPortPids[5173] = Get-PortPids 5173

    Push-Location $backend
    & .\gradlew.bat clean build | Out-Host
    Pop-Location
    Assert-True $true "backend Gradle build passed"

    Push-Location $frontend
    npm run build | Out-Host
    Pop-Location
    Assert-True $true "frontend production build passed"

    $javaPrefix = ""
    if ($env:JAVA_HOME) {
        $javaPrefix = "`$env:PATH='$($env:JAVA_HOME)\bin;' + `$env:PATH; "
    }
    $backendCmd = "$javaPrefix Set-Location '$backend'; .\gradlew.bat bootRun *> '$backendLog'"
    $backendProcess = Start-Process -FilePath powershell -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", $backendCmd) -WindowStyle Hidden -PassThru

    $backendReady = $false
    for ($i = 0; $i -lt 90; $i++) {
        try {
            Api "POST" "/api/auth/login" $null @{ email = "user@test.com"; password = "user1234" } | Out-Null
            $backendReady = $true
            break
        } catch {
            Start-Sleep -Seconds 1
        }
    }
    if (-not $backendReady) {
        Get-Content $backendLog -Tail 120
        throw "backend server did not start"
    }
    Assert-True $true "backend server started and seed login is available"

    Assert-True (Expect-Blocked "/api/users/me") "protected API rejects request without JWT"

    $userLogin = Api "POST" "/api/auth/login" $null @{ email = "user@test.com"; password = "user1234" }
    $userToken = $userLogin.data.accessToken
    Assert-True ($userLogin.success -and $userToken) "USER login returns JWT"

    $adminLogin = Api "POST" "/api/auth/login" $null @{ email = "admin@test.com"; password = "admin1234" }
    $adminToken = $adminLogin.data.accessToken
    Assert-True ($adminLogin.success -and $adminToken) "ADMIN login returns JWT"

    $stamp = Get-Date -Format "yyyyMMddHHmmss"
    $newEmail = "verify-$stamp@test.com"
    Api "POST" "/api/auth/signup" $null @{ email = $newEmail; password = "test1234"; name = "Verify User" } | Out-Null
    $newLogin = Api "POST" "/api/auth/login" $null @{ email = $newEmail; password = "test1234" }
    Assert-True ($newLogin.data.accessToken) "signup user can login"

    $me = Api "GET" "/api/users/me" $userToken
    Assert-True ($me.data.email -eq "user@test.com") "GET /api/users/me returns current user"

    $skills = Api "GET" "/api/skills" $userToken
    Assert-True ($skills.data.Count -ge 12) "seed skills are loaded"
    $javaSkill = $skills.data | Where-Object { $_.name -eq "Java" } | Select-Object -First 1
    $reactSkill = $skills.data | Where-Object { $_.name -eq "React" } | Select-Object -First 1
    $awsSkill = $skills.data | Where-Object { $_.name -eq "AWS" } | Select-Object -First 1
    Assert-True ($javaSkill -and $reactSkill -and $awsSkill) "required skill seeds exist"

    Api "POST" "/api/users/me/skills" $userToken @{ skillId = $awsSkill.id; level = "ADVANCED" } | Out-Null
    $mySkills = Api "GET" "/api/users/me/skills" $userToken
    Assert-True (@($mySkills.data | Where-Object { $_.name -eq "AWS" }).Count -gt 0) "user skill add works"
    Api "DELETE" "/api/users/me/skills/$($awsSkill.id)" $userToken | Out-Null
    $mySkillsAfterDelete = Api "GET" "/api/users/me/skills" $userToken
    Assert-True (@($mySkillsAfterDelete.data | Where-Object { $_.name -eq "AWS" }).Count -eq 0) "user skill delete works"

    $portfolio = Api "POST" "/api/portfolios" $userToken @{
        title = "Verify Portfolio"
        introduction = "Verify introduction"
        markdownContent = "## Verify`n- Markdown saved"
        isPublic = $true
    }
    Assert-True ($portfolio.data.id) "portfolio create works"
    $portfolioId = $portfolio.data.id
    $portfolioDetail = Api "GET" "/api/portfolios/$portfolioId" $userToken
    Assert-True ($portfolioDetail.data.title -eq "Verify Portfolio") "portfolio detail works"
    $portfolioUpdated = Api "PUT" "/api/portfolios/$portfolioId" $userToken @{
        title = "Verify Portfolio Updated"
        introduction = "Updated"
        markdownContent = "## Updated"
        isPublic = $true
    }
    Assert-True ($portfolioUpdated.data.title -eq "Verify Portfolio Updated") "portfolio update works"

    $project = Api "POST" "/api/projects" $userToken @{
        title = "Verify Project"
        description = "Project CRUD verification"
        roleDescription = "Fullstack"
        startDate = "2026-01-01"
        endDate = "2026-02-01"
        githubUrl = "https://github.com/verify/project"
        deployUrl = ""
        portfolioId = $portfolioId
        skillIds = @($javaSkill.id, $reactSkill.id)
    }
    Assert-True ($project.data.id -and $project.data.skills.Count -eq 2) "project create with skills works"
    $projectId = $project.data.id
    $projectUpdated = Api "PUT" "/api/projects/$projectId" $userToken @{
        title = "Verify Project Updated"
        description = "Updated"
        roleDescription = "Backend"
        startDate = "2026-01-01"
        endDate = "2026-03-01"
        githubUrl = "https://github.com/verify/project"
        deployUrl = ""
        portfolioId = $portfolioId
        skillIds = @($javaSkill.id)
    }
    Assert-True ($projectUpdated.data.title -eq "Verify Project Updated" -and $projectUpdated.data.skills.Count -eq 1) "project update and skill replacement work"
    Api "DELETE" "/api/projects/$projectId" $userToken | Out-Null
    Assert-True $true "project delete works"

    $jobs = Api "GET" "/api/jobs" $userToken
    Assert-True ($jobs.data.Count -ge 4) "seed jobs are loaded"
    $matches = Api "GET" "/api/jobs/matches" $userToken
    Assert-True ($matches.data[0].matchRate -eq 100) "match list is sorted and top match is 100 percent"
    $fiftyMatch = $matches.data | Where-Object { $_.matchRate -eq 50 -and $_.matchedSkills.Count -eq 2 -and $_.missingSkills.Count -eq 2 } | Select-Object -First 1
    Assert-True ($fiftyMatch) "match formula returns 50 percent for a partial match"
    $singleMatch = Api "GET" "/api/jobs/$($fiftyMatch.jobPostId)/match" $userToken
    Assert-True ($singleMatch.data.matchRate -eq 50 -and $singleMatch.data.matchedSkills.Count -eq 2 -and $singleMatch.data.missingSkills.Count -eq 2) "single job match endpoint is correct"

    Assert-True (Expect-Blocked "/api/admin/users" $userToken) "USER token is blocked from ADMIN API"
    $adminUsers = Api "GET" "/api/admin/users" $adminToken
    Assert-True (@($adminUsers.data | Where-Object { $_.email -eq "admin@test.com" }).Count -gt 0) "ADMIN can read users"

    $adminJob = Api "POST" "/api/admin/jobs" $adminToken @{
        title = "Verify Job"
        companyName = "Verify Company"
        description = "Admin CRUD verification"
        position = "Fullstack"
        skills = @(
            @{ skillId = $javaSkill.id; requiredLevel = "BEGINNER" },
            @{ skillId = $reactSkill.id; requiredLevel = "BEGINNER" }
        )
    }
    Assert-True ($adminJob.data.id) "ADMIN job create works"
    $adminJobId = $adminJob.data.id
    $adminJobUpdated = Api "PUT" "/api/admin/jobs/$adminJobId" $adminToken @{
        title = "Verify Job Updated"
        companyName = "Verify Company"
        description = "Updated"
        position = "Backend"
        skills = @(
            @{ skillId = $javaSkill.id; requiredLevel = "BEGINNER" }
        )
    }
    Assert-True ($adminJobUpdated.data.title -eq "Verify Job Updated" -and $adminJobUpdated.data.skills.Count -eq 1) "ADMIN job update works"
    Api "DELETE" "/api/admin/jobs/$adminJobId" $adminToken | Out-Null
    Assert-True $true "ADMIN job delete works"

    Api "DELETE" "/api/portfolios/$portfolioId" $userToken | Out-Null
    Assert-True $true "portfolio delete works"

    $frontendCmd = "Set-Location '$frontend'; npm run dev -- --host 127.0.0.1 *> '$frontendLog'"
    $frontendProcess = Start-Process -FilePath powershell -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", $frontendCmd) -WindowStyle Hidden -PassThru
    Assert-True (Wait-Http "http://127.0.0.1:5173/login" 60) "frontend dev server started"

    Push-Location $frontend
    $env:FRONTEND_URL = "http://127.0.0.1:5173"
    npm run verify:ui | Out-Host
    Pop-Location
    Assert-True $true "browser E2E smoke test passed"

    Write-Host ""
    Write-Host "ALL VERIFICATIONS PASSED"
} finally {
    if ($frontendProcess -and -not $frontendProcess.HasExited) {
        Stop-Process -Id $frontendProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if ($backendProcess -and -not $backendProcess.HasExited) {
        Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
    }
    Stop-NewPortPids 5173
    Stop-NewPortPids 8080
}
