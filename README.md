## 주요 기능

- 회원가입/로그인, Spring Security + JWT 인증
- BCryptPasswordEncoder 기반 비밀번호 암호화
- USER/ADMIN 권한 분리
- 포트폴리오 CRUD와 Markdown 미리보기/렌더링
- 프로젝트 경험 CRUD와 프로젝트별 기술 스택 연결
- 사용자 기술 스택 추가/삭제 및 수준 관리
- 채용공고 목록/상세 조회
- 관리자 채용공고 등록/수정/삭제, 사용자 목록 조회
- 관리자 페이지에서 잡코리아 개발자 공고 수집 및 DB 저장
- 수집 공고의 원문 링크 제공 및 채용공고 출처 필터링
- 채용공고 요구 기술 대비 내 기술 매칭률 계산
- 기술 카테고리 분포와 채용공고 매칭률 차트
- 대시보드 인사이트: 포트폴리오 완성도, 부족 기술 우선순위, 최근 프로젝트, 기술 수준 요약
- 채용공고 검색/매칭률 필터와 부족 기술 미리보기
- 기술 스택 카테고리별 그룹 표시
- 포트폴리오 상세 화면 PDF 내보내기

## 필수 사용 기술

- Backend: Java, Spring Boot, Spring Data JPA, Spring Security
- Frontend: React, Vite, React Router, Axios
- Database: H2
- Auth: JWT, BCryptPasswordEncoder
- Crawling: Jsoup
- Visualization/PDF: Recharts, marked, jsPDF, html2canvas

## 폴더 구조

```text
portfolio-management-system/
├─ backend/
├─ frontend/
├─ docs/
│  ├─ API.md
│  └─ ERD.md
└─ README.md
```

## 실행 방법

### 백엔드

```powershell
cd backend
gradlew.bat bootRun
```

macOS/Linux:

```bash
cd backend
./gradlew bootRun
```

Backend: `http://localhost:8080`

H2 Console: `http://localhost:8080/h2-console`

- JDBC URL: `jdbc:h2:mem:portfolio`
- User: `sa`
- Password: 빈 값

### 프론트엔드

```powershell
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## 전체 자동 검증 방법

아래 명령은 백엔드 빌드, 프론트 빌드, 백엔드 서버 실행, API 기능 검증, 프론트 개발 서버 실행, 브라우저 E2E 검증을 한 번에 수행합니다.

```powershell
cd C:\Users\조현민\Desktop\portfolio-management-system
powershell -NoProfile -ExecutionPolicy Bypass -File .\docs\verify.ps1
```

다른 PC에서 처음 실행하는 경우 브라우저 자동 검증을 위해 한 번만 아래 명령을 실행하세요.

```powershell
cd frontend
npx playwright install chromium
```

## 테스트 계정

| 권한 | 이메일 | 비밀번호 |
| --- | --- | --- |
| ADMIN | `admin@test.com` | `admin1234` |
| USER | `user@test.com` | `user1234` |

## API 요약

자세한 API 표는 [docs/API.md](docs/API.md)를 참고하세요.

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/users/me`
- `POST /api/portfolios`
- `GET /api/portfolios/me`
- `POST /api/projects`
- `GET /api/projects/me`
- `GET /api/skills`
- `POST /api/users/me/skills`
- `GET /api/jobs`
- `GET /api/jobs/{id}/match`
- `GET /api/jobs/matches`
- `POST /api/admin/jobs`
- `POST /api/admin/jobs/crawl/jobkorea?keyword=개발자&limit=12`
- `GET /api/admin/users`

## ERD 및 테이블 설명

자세한 ERD는 [docs/ERD.md](docs/ERD.md)를 참고하세요.

핵심 테이블:

- `User`: 사용자 계정, 이메일, 암호화 비밀번호, 이름, 권한
- `Portfolio`: 사용자별 포트폴리오, 자기소개, Markdown 본문, 공개 여부
- `Project`: 프로젝트 경험, 역할, 기간, GitHub/배포 링크
- `Skill`: 전체 기술 스택 마스터
- `UserSkill`: 사용자가 보유한 기술과 수준
- `ProjectSkill`: 프로젝트와 기술 스택 연결
- `JobPost`: 채용공고, 수집 출처, 원문 URL, 외부 공고 ID, 수집 시각
- `JobSkill`: 채용공고 요구 기술

## 잡코리아 공고 수집 기능

관리자는 관리자 채용공고 페이지에서 검색어와 수집 개수를 입력해 잡코리아 개발자 공고를 DB에 저장할 수 있습니다. 저장된 공고는 기존 샘플 공고와 동일하게 채용공고 목록, 상세 화면, 대시보드 매칭률 계산 대상에 포함됩니다.

동작 흐름:

1. 프론트엔드 관리자 화면에서 `잡코리아 수집` 버튼을 클릭합니다.
2. `POST /api/admin/jobs/crawl/jobkorea` API가 호출됩니다.
3. 백엔드가 Jsoup으로 잡코리아 검색 결과와 공고 정보를 읽습니다.
4. 공고명, 회사명, 직무, 설명, 원문 URL, 외부 공고 ID, 요구 기술 키워드를 정리합니다.
5. `externalId`와 `sourceName` 기준으로 이미 저장된 공고인지 확인해 중복 저장을 방지합니다.
6. 수집된 기술명이 기존 `Skill`에 없으면 새 기술로 저장하고, `JobSkill`로 공고와 연결합니다.
7. 사용자는 채용공고 목록/상세 화면에서 수집 출처, 수집 시각, 원문 공고 링크를 확인할 수 있습니다.

관련 파일:

- `backend/src/main/java/com/example/portfolio/service/JobKoreaCrawlerService.java`: 잡코리아 페이지 요청, HTML 파싱, 공고 정보/기술 키워드 추출
- `backend/src/main/java/com/example/portfolio/service/JobService.java`: 수집 결과를 `JobPost`, `Skill`, `JobSkill`에 저장하고 중복 여부 처리
- `backend/src/main/java/com/example/portfolio/controller/AdminJobController.java`: 관리자 전용 잡코리아 수집 API 제공
- `backend/src/main/java/com/example/portfolio/dto/CrawledJobPost.java`: 크롤링된 공고 1건을 전달하는 내부 DTO
- `backend/src/main/java/com/example/portfolio/dto/CrawlerResponses.java`: 수집 결과 응답 DTO
- `backend/src/main/java/com/example/portfolio/entity/JobPost.java`: `sourceName`, `sourceUrl`, `externalId`, `crawledAt` 필드로 수집 공고 메타데이터 관리
- `backend/src/main/java/com/example/portfolio/repository/JobPostRepository.java`: `sourceName`과 `externalId` 기준 중복 공고 조회
- `frontend/src/App.jsx`: 관리자 수집 UI, 채용공고 출처 필터, 원문 공고 링크 표시

## 매칭률 계산 방식

```text
매칭률 = 일치한 기술 개수 / 채용공고 요구 기술 개수 * 100
```

예시:

- 사용자 기술: Java, Spring Boot, React
- 공고 요구 기술: Java, Spring Boot, JPA, MySQL
- 일치 기술: Java, Spring Boot
- 부족 기술: JPA, MySQL
- 매칭률: 2 / 4 * 100 = 50%

`GET /api/jobs/matches`는 모든 채용공고에 대해 로그인 사용자의 매칭률을 계산하고 높은 순서대로 반환합니다.

## 화면별 설명

- LoginPage: 이메일/비밀번호 로그인, JWT 저장
- SignupPage: 회원가입
- DashboardPage: 내 이름, 기술 스택 요약, 차트, 매칭률 상위 공고
- PortfolioEditorPage: Markdown 입력과 실시간 미리보기
- PortfolioDetailPage: Markdown 렌더링, 프로젝트 목록, PDF 내보내기
- ProjectListPage: 내 프로젝트 목록, 수정/삭제
- ProjectFormPage: 프로젝트 정보와 사용 기술 선택
- SkillManagePage: 전체 기술 조회, 내 기술 추가/삭제
- JobListPage: 공고 목록, 내 매칭률, 출처 필터, 원문 공고 링크
- JobDetailPage: 요구 기술, 일치 기술, 부족 기술, 매칭률, 수집 공고 원문 링크
- AdminJobManagePage: ADMIN 전용 채용공고 등록/수정/삭제, 잡코리아 공고 수집
- AdminUserManagePage: ADMIN 전용 사용자 목록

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

MySQL에서 데이터베이스를 먼저 생성합니다.

```sql
CREATE DATABASE portfolio_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Seed 데이터

앱 실행 시 H2 메모리 DB에 다음 데이터가 자동 생성됩니다.

- 관리자 계정: `admin@test.com / admin1234`
- 일반 사용자 계정: `user@test.com / user1234`
- 기본 기술: Java, Spring Boot, JPA, Spring Security, REST API, React, JavaScript, HTML, CSS, TypeScript, Next.js, MySQL, H2, PostgreSQL, Redis, GitHub, Figma, Docker, Linux, CI/CD, AWS
- 샘플 공고: 백엔드 개발자, 프론트엔드 개발자, 풀스택 개발자, 주니어 웹 개발자, React TypeScript 개발자, Spring Security 백엔드, DevOps형 웹 개발자, 클라우드 풀스택 인턴
- 샘플 프로젝트: 도서 대여 관리 시스템, 포트폴리오 관리 시스템, 팀 프로젝트 협업 대시보드, Docker 배포 실습 랩
- 잡코리아 수집 공고는 관리자 페이지에서 수집 버튼을 실행하면 H2 DB에 추가 저장됩니다.

## 검증 결과

- 프론트엔드 `npm run build` 성공
- 백엔드 `gradlew.bat clean build` 성공
- `docs/verify.ps1` 전체 자동 검증 성공
- 잡코리아 공고 수집 API 실행 및 DB 저장 확인
- 수집 공고 원문 URL 반환 및 브라우저에서 원문 공고 이동 확인
- 대시보드에서 수집 공고 포함 매칭률 데이터 표시 확인
- 검증 항목: 회원가입, USER 로그인, ADMIN 로그인, JWT 없는 보호 API 차단, 내 정보 조회, 기술 스택 조회/추가/삭제, 포트폴리오 생성/조회/수정/삭제, 프로젝트 생성/수정/삭제, 채용공고 목록, 전체 매칭률 정렬, 단일 공고 매칭률 공식, USER의 ADMIN API 차단, ADMIN 사용자 조회, ADMIN 채용공고 등록/수정/삭제
- 브라우저 E2E 검증 항목: USER 로그인 후 대시보드 렌더링, 채용공고 매칭률 표시, 프로젝트 더미 데이터 표시, 기술 스택 더미 데이터 표시, USER 관리자 페이지 접근 거부, 포트폴리오 PDF 버튼 표시, ADMIN 사용자 관리 페이지 렌더링, 브라우저 런타임 오류 없음

## 미완성 또는 단순화한 기능

- `MatchResult`는 DB 저장 대신 실시간 계산 방식으로 구현했습니다.
- PDF 내보내기는 프론트에서 현재 포트폴리오 상세 화면을 캡처해 PDF로 저장합니다.
