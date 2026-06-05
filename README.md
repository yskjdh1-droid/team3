# Portfolio Management System

기술 역량 포트폴리오 관리와 채용공고 매칭률 확인을 위한 Spring Boot + React 프로젝트입니다. 사용자는 포트폴리오, 프로젝트 경험, 기술 스택을 관리하고, 서버가 자동 수집한 잡코리아 개발자 공고와 본인 기술 스택의 매칭률을 확인할 수 있습니다.

## 실행 방법

### Backend

```powershell
cd backend
gradlew.bat bootRun
```

- API 서버: `http://localhost:8080`
- H2 콘솔: `http://localhost:8080/h2-console`
- JDBC URL: `jdbc:h2:mem:portfolio`
- User: `sa`
- Password: 빈 값

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

- 화면 주소: `http://localhost:5173`

## 테스트 계정

| 권한 | 이메일 | 비밀번호 |
| --- | --- | --- |
| USER | `user@test.com` | `user1234` |
| ADMIN | `admin@test.com` | `admin1234` |

## 폴더 구조

```text
portfolio-management-system/
├─ backend/
│  ├─ build.gradle
│  └─ src/main/
│     ├─ java/com/example/portfolio/
│     └─ resources/application.properties
├─ frontend/
│  ├─ package.json
│  ├─ index.html
│  └─ src/
├─ docs/
└─ README.md
```

## Backend 주요 파일 역할

- `PortfolioBackendApplication.java`: Spring Boot 시작점입니다. `@EnableScheduling`으로 자동 크롤링 스케줄러를 활성화합니다.
- `config/SecurityConfig.java`: Spring Security 설정입니다. JWT 인증 필터, CORS, USER/ADMIN 접근 권한을 설정합니다.
- `security/JwtUtil.java`: JWT 토큰 생성과 검증을 담당합니다.
- `security/JwtAuthenticationFilter.java`: 요청의 `Authorization: Bearer ...` 토큰을 읽어 인증 정보를 SecurityContext에 넣습니다.
- `security/CustomUserDetailsService.java`: 로그인 시 이메일 기준으로 사용자 정보를 불러옵니다.
- `config/DataSeeder.java`: 실행 시 H2 DB에 테스트 계정, 기술 스택, 샘플 공고, 샘플 프로젝트를 넣습니다.
- `entity/`: JPA 엔티티입니다. `User`, `Portfolio`, `Project`, `Skill`, `UserSkill`, `JobPost`, `JobSkill` 등이 있습니다.
- `repository/`: Spring Data JPA Repository입니다. DB 조회와 저장은 Repository를 통해 처리합니다.
- `controller/AuthController.java`: 회원가입과 로그인 API를 제공합니다.
- `controller/UserController.java`: 내 정보, 사용자 기술 스택, 관리자 사용자 목록 API를 제공합니다.
- `controller/PortfolioController.java`: 포트폴리오 생성/조회/수정/삭제 API를 제공합니다.
- `controller/ProjectController.java`: 프로젝트 경험 생성/조회/수정/삭제 API를 제공합니다.
- `controller/SkillController.java`: 전체 기술 스택 조회 API를 제공합니다.
- `controller/JobController.java`: 채용공고 목록, 매칭률, 자동 크롤링 상태 조회 API를 제공합니다.
- `controller/AdminJobController.java`: 관리자용 채용공고 관리 API와 수동 크롤링 API를 제공합니다.
- `service/JobKoreaCrawlerService.java`: 잡코리아 검색 결과와 공고 상세 URL을 파싱하고, 개발자 공고 정보를 추출합니다.
- `service/JobService.java`: 채용공고 CRUD, 크롤링 결과 저장, 중복 공고 방지, 매칭률 계산, 크롤링 상태 관리를 담당합니다.
- `scheduler/JobKoreaAutoCrawler.java`: 서버 실행 후 자동으로 잡코리아 개발자 공고를 수집하고, 이후 일정 주기로 다시 수집합니다.
- `dto/Requests.java`, `dto/Responses.java`: API 요청/응답 DTO입니다. Entity를 직접 응답하지 않도록 분리했습니다.
- `dto/CrawledJobPost.java`, `dto/CrawlerResponses.java`: 크롤링 결과와 크롤링 상태 응답 DTO입니다.
- `exception/GlobalExceptionHandler.java`: 예외 응답 형식을 공통으로 처리합니다.

## Frontend 주요 파일 역할

- `src/App.jsx`: 라우팅과 로그인 상태, 대시보드 공통 데이터를 관리합니다. 로그인 후 사용자 정보, 기술 스택, 공고, 매칭률, 크롤링 상태를 불러옵니다.
- `src/api.js`: 백엔드 API 호출 모음입니다. JWT 토큰을 자동으로 Authorization 헤더에 포함합니다.
- `src/pages/Login.jsx`: 로그인 화면입니다. 성공 시 JWT를 localStorage에 저장합니다.
- `src/pages/Signup.jsx`: 회원가입 화면입니다.
- `src/pages/Main.jsx`: 대시보드 화면입니다. 추천 공고 카드, 지도, 자동 수집 상태, 매칭률 정보를 보여줍니다.
- `src/components/JobMap.jsx`: 선택된 채용공고 위치를 Google Maps 임베드로 표시하고, 지도 위 좌우 버튼으로 추천 공고를 넘깁니다.
- `src/pages/JobList.jsx`: 채용공고 목록 화면입니다. 전체 공고, 매칭률, 부족 기술, 자동 수집 상태, 잡코리아 상세 공고 링크를 표시합니다.
- `src/pages/Resume.jsx`: 포트폴리오 작성/수정 화면입니다. Markdown 내용, 프로젝트 경험, 기술 스택을 보여주고 PDF 내보내기를 제공합니다.
- `src/assets/backend-developer-card.png`: 대시보드 왼쪽 추천 카드에 사용되는 개발자 이미지입니다.
- `src/pages/*.css`, `src/components/*.css`: 각 화면과 컴포넌트 스타일입니다.

## 작동 메커니즘

### 로그인과 인증

1. 사용자가 `POST /api/auth/login`으로 이메일과 비밀번호를 전송합니다.
2. 백엔드는 BCrypt로 비밀번호를 검증합니다.
3. 로그인 성공 시 JWT accessToken을 반환합니다.
4. 프론트엔드는 accessToken을 localStorage에 저장합니다.
5. 이후 API 요청은 `Authorization: Bearer {token}` 헤더를 포함합니다.
6. Spring Security의 JWT 필터가 토큰을 검증하고 USER/ADMIN 권한을 확인합니다.

### 자동 잡코리아 공고 수집

1. 서버가 실행되면 `JobKoreaAutoCrawler`가 일정 시간 후 자동으로 실행됩니다.
2. `JobKoreaCrawlerService`가 잡코리아 개발자 검색 결과를 읽고 공고 제목, 회사명, 직무, 설명, 원문 URL, 요구 기술 키워드를 추출합니다.
3. `JobService`가 `sourceName`, `externalId` 기준으로 중복 공고를 확인합니다.
4. 새 공고는 `JobPost`로 저장하고, 요구 기술은 `Skill`, `JobSkill`로 연결합니다.
5. 프론트는 `GET /api/jobs/crawl-status`로 최근 수집 시각, 수집 개수, 저장 개수, 전체 공고 수를 표시합니다.
6. 대시보드와 채용공고 목록은 60초마다 데이터를 다시 불러와 자동 수집 결과를 화면에 반영합니다.

### 매칭률 계산

```text
매칭률 = 일치한 기술 개수 / 채용공고 요구 기술 개수 * 100
```

예시:

- 사용자 기술: Java, Spring Boot, React
- 공고 요구 기술: Java, Spring Boot, JPA, MySQL
- 일치 기술: Java, Spring Boot
- 부족 기술: JPA, MySQL
- 매칭률: 2 / 4 * 100 = 50%

`GET /api/jobs/matches`는 전체 채용공고에 대해 로그인 사용자의 매칭률을 계산하고 높은 순서대로 반환합니다.

### 대시보드 지도 연동

1. 대시보드는 채용공고와 매칭률을 합쳐 높은 순서로 정렬합니다.
2. 왼쪽 추천 카드에는 현재 선택된 공고의 회사명, 직무, 매칭률, 요구 기술을 표시합니다.
3. 가운데 지도는 같은 선택 공고의 위치를 표시합니다.
4. 왼쪽 추천 카드의 좌우 버튼이나 지도 위 좌우 버튼을 누르면 동일한 공고 인덱스가 변경되어 카드와 지도가 함께 갱신됩니다.

### 채용공고 상세 링크

- 크롤링으로 저장된 공고는 잡코리아 원문 URL을 `sourceUrl`로 저장합니다.
- 공고 목록의 `상세 공고` 버튼은 `sourceUrl`이 있으면 원문 공고로 이동합니다.
- 샘플 공고처럼 원문 URL이 없으면 회사명, 공고명, 직무를 이용한 잡코리아 검색 URL로 이동합니다.

### PDF 내보내기

1. 사용자가 포트폴리오 화면에서 자기소개와 Markdown 내용을 작성합니다.
2. 화면에는 저장된 프로젝트 경험과 기술 스택이 함께 표시됩니다.
3. `PDF 내보내기` 버튼을 누르면 `html2canvas`가 포트폴리오 영역을 이미지로 캡처합니다.
4. `jsPDF`가 캡처 이미지를 A4 PDF 페이지로 변환합니다.
5. 파일명은 `{사용자이름}_portfolio.pdf` 형식으로 저장됩니다.

## 주요 API

| Method | URL | 설명 |
| --- | --- | --- |
| POST | `/api/auth/signup` | 회원가입 |
| POST | `/api/auth/login` | 로그인, JWT 발급 |
| GET | `/api/users/me` | 내 정보 조회 |
| GET | `/api/users/me/skills` | 내 기술 스택 조회 |
| POST | `/api/users/me/skills` | 내 기술 스택 추가 |
| DELETE | `/api/users/me/skills/{skillId}` | 내 기술 스택 삭제 |
| GET | `/api/skills` | 전체 기술 목록 |
| GET | `/api/portfolios/me` | 내 포트폴리오 조회 |
| POST | `/api/portfolios` | 포트폴리오 생성 |
| PUT | `/api/portfolios/{id}` | 포트폴리오 수정 |
| DELETE | `/api/portfolios/{id}` | 포트폴리오 삭제 |
| GET | `/api/projects/me` | 내 프로젝트 조회 |
| POST | `/api/projects` | 프로젝트 생성 |
| PUT | `/api/projects/{id}` | 프로젝트 수정 |
| DELETE | `/api/projects/{id}` | 프로젝트 삭제 |
| GET | `/api/jobs` | 채용공고 목록 |
| GET | `/api/jobs/{jobId}/match` | 단일 공고 매칭률 |
| GET | `/api/jobs/matches` | 전체 공고 매칭률 |
| GET | `/api/jobs/crawl-status` | 자동 크롤링 상태 |
| POST | `/api/admin/jobs` | 관리자 공고 생성 |
| PUT | `/api/admin/jobs/{id}` | 관리자 공고 수정 |
| DELETE | `/api/admin/jobs/{id}` | 관리자 공고 삭제 |
| POST | `/api/admin/jobs/crawl/jobkorea` | 관리자 수동 크롤링 실행 |
| GET | `/api/admin/users` | 관리자 사용자 목록 |

## 기본 데이터

앱 실행 시 H2 메모리 DB에 기본 데이터가 생성됩니다.

- USER: `user@test.com / user1234`
- ADMIN: `admin@test.com / admin1234`
- 기본 기술: Java, Spring Boot, JPA, Spring Security, REST API, React, JavaScript, HTML, CSS, TypeScript, Next.js, MySQL, H2, PostgreSQL, Redis, GitHub, Figma, Docker, Linux, CI/CD, AWS
- 샘플 공고: 백엔드, 프론트엔드, 풀스택, 주니어 웹, React TypeScript, Spring Security, DevOps형 웹, 클라우드 풀스택 인턴
- 샘플 프로젝트: 도서 대여 관리 시스템, 포트폴리오 관리 시스템, 팀 프로젝트 협업 대시보드, Docker 배포 실습 랩

## 검증 명령

```powershell
cd backend
gradlew.bat test
```

```powershell
cd frontend
npm run build
```

현재 확인된 항목:

- 백엔드 테스트 성공
- 프론트엔드 빌드 성공
- 로그인 후 대시보드 표시 확인
- 자동 크롤링 상태 API 응답 확인
- 채용공고 38개 표시 확인
- 채용공고별 상세 공고 링크 표시 확인
- 대시보드 추천 공고와 지도 좌우 이동 연동 확인
- 포트폴리오 화면 PDF 내보내기 버튼 표시 확인

## MySQL로 변경하는 방법

`backend/build.gradle`에 MySQL 드라이버를 추가합니다.

```gradle
runtimeOnly 'com.mysql:mysql-connector-j'
```

`backend/src/main/resources/application.properties`를 아래처럼 변경합니다.

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/portfolio_management?serverTimezone=Asia/Seoul&characterEncoding=UTF-8
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
spring.jpa.hibernate.ddl-auto=update
```

MySQL에서 DB를 생성합니다.

```sql
CREATE DATABASE portfolio_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
