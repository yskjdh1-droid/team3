# 기술 역량 포트폴리오 관리 및 채용공고 매칭 시스템

사용자가 자신의 기술 스택, 프로젝트 경험, 포트폴리오 내용을 관리하고 채용공고 요구 기술과 비교해 매칭률을 확인할 수 있는 웹 서비스입니다. 백엔드는 Spring Boot 기반 REST API로 구성되어 있고, 프론트엔드는 React로 구현되어 있습니다.

## 주요 기능

- 회원가입, 로그인, JWT 기반 인증
- Spring Security 기반 USER/ADMIN 권한 처리
- 포트폴리오 Markdown 작성 및 저장
- 프로젝트 경험 등록, 조회, 삭제
- 사용자 기술 스택 등록, 삭제
- 채용공고 자동 수집 및 목록 표시
- 사용자 기술 스택과 채용공고 요구 기술 매칭률 계산
- 채용공고 위치 지도 표시
- 잡코리아 원문 공고 링크 연결
- 이력서/포트폴리오 PDF 내보내기
- Gemini AI 기반 이력서 첨삭

## 사용 기술

### Backend

- Java 21
- Spring Boot
- Spring Data JPA
- Spring Security
- JWT
- H2 Database
- Gradle

### Frontend

- React
- Vite
- React Router
- React Markdown
- html2canvas
- jsPDF

### External API

- Gemini API
- Google Maps Embed
- 잡코리아 채용공고 수집

## 폴더 구조

```text
portfolio-management-system/
├─ backend/
│  ├─ build.gradle
│  └─ src/main/
│     ├─ java/com/example/portfolio/
│     │  ├─ config/
│     │  ├─ controller/
│     │  ├─ dto/
│     │  ├─ entity/
│     │  ├─ exception/
│     │  ├─ repository/
│     │  ├─ scheduler/
│     │  ├─ security/
│     │  └─ service/
│     └─ resources/application.properties
├─ frontend/
│  ├─ package.json
│  ├─ index.html
│  └─ src/
│     ├─ assets/
│     ├─ components/
│     ├─ pages/
│     └─ api.js
├─ docs/
└─ README.md
```

## 실행 방법

### Backend 실행

```powershell
cd backend
gradlew.bat bootRun
```

- Backend: `http://localhost:8080`
- H2 Console: `http://localhost:8080/h2-console`
- JDBC URL: `jdbc:h2:mem:portfolio`
- User: `sa`
- Password: 없음

### Frontend 실행

```powershell
cd frontend
npm install
npm run dev
```

- Frontend: `http://localhost:5173`

## 테스트 계정

| 권한 | 이메일 | 비밀번호 |
| --- | --- | --- |
| USER | `user@test.com` | `user1234` |
| ADMIN | `admin@test.com` | `admin1234` |

## Gemini AI 첨삭 설정

AI 첨삭 기능은 Gemini API 키가 있을 때만 동작합니다. API 키는 코드에 저장하지 않고 실행 환경변수로 주입합니다.

```powershell
$env:GEMINI_API_KEY="발급받은_API_KEY"
cd backend
gradlew.bat bootRun
```

현재 기본 모델은 `gemini-3.5-flash`입니다.

API 키가 없으면 AI 첨삭 화면에서 “Gemini API 키가 설정되어 있지 않아 현재 AI 첨삭을 사용할 수 없습니다.” 메시지를 표시합니다.

## 작동 메커니즘

### 인증과 권한 처리

1. 사용자가 이메일과 비밀번호로 로그인합니다.
2. 백엔드는 BCrypt로 비밀번호를 검증합니다.
3. 로그인 성공 시 JWT accessToken을 발급합니다.
4. 프론트엔드는 토큰을 localStorage에 저장합니다.
5. 이후 API 요청에는 `Authorization: Bearer {token}` 헤더가 포함됩니다.
6. Spring Security의 JWT 필터가 토큰을 검증하고 USER/ADMIN 권한을 확인합니다.

### 채용공고 자동 수집

1. 서버가 실행되면 `JobKoreaAutoCrawler`가 자동으로 동작합니다.
2. 서버 시작 3초 후 첫 수집을 실행합니다.
3. 이후 10분마다 잡코리아 개발자 공고를 다시 수집합니다.
4. `JobKoreaCrawlerService`가 공고명, 회사명, 직무, 설명, 원문 URL, 요구 기술 키워드를 추출합니다.
5. `JobService`가 중복 공고를 확인한 뒤 `JobPost`, `JobSkill`로 저장합니다.
6. 프론트엔드는 `GET /api/jobs/crawl-status`로 최근 수집 시간, 수집 개수, 오류 여부를 표시합니다.

설정값:

```properties
app.crawler.initial-delay-ms=3000
app.crawler.fixed-delay-ms=600000
```

### 매칭률 계산

사용자의 보유 기술과 채용공고 요구 기술을 비교합니다.

```text
매칭률 = 일치한 기술 개수 / 채용공고 요구 기술 개수 * 100
```

예시:

- 사용자 기술: Java, Spring Boot, React
- 공고 요구 기술: Java, Spring Boot, JPA, MySQL
- 일치 기술: Java, Spring Boot
- 부족 기술: JPA, MySQL
- 매칭률: 2 / 4 * 100 = 50%

`GET /api/jobs/matches`는 전체 공고에 대한 매칭률을 계산하고 높은 순서대로 반환합니다.

### Gemini AI 이력서 첨삭

AI 첨삭은 한 번의 API 요청으로 진단과 수정본을 함께 생성합니다.

1. 사용자가 상단의 `AI 첨삭` 버튼을 누릅니다.
2. 현재 자기소개, Markdown 본문, 프로젝트 경험, 기술 스택, 부족 기술을 백엔드로 전송합니다.
3. 백엔드는 Gemini API에 한 번만 요청합니다.
4. 응답에는 부족한 점, 강점, 보완 방향, 첨삭된 자기소개, 첨삭된 Markdown 본문이 포함됩니다.
5. 화면에는 먼저 부족한 점과 보완 방향을 표시합니다.
6. 사용자가 `첨삭 예시본 받기`를 누르면 이미 받아온 수정본을 보여줍니다.
7. 사용자가 `첨삭본 적용`을 누르면 입력창 내용이 첨삭본으로 변경됩니다.
8. 최종 저장은 사용자가 `포트폴리오 저장` 버튼을 눌러 반영합니다.

### PDF 내보내기

1. 사용자가 이력서/포트폴리오 화면에서 내용을 작성합니다.
2. 화면에는 포트폴리오 제목, 자기소개, Markdown 본문, 프로젝트 경험, 기술 스택이 표시됩니다.
3. `PDF 내보내기` 버튼을 누르면 `html2canvas`가 현재 포트폴리오 영역을 이미지로 캡처합니다.
4. `jsPDF`가 캡처 이미지를 PDF 페이지로 변환합니다.
5. `{사용자이름}_portfolio.pdf` 형식으로 파일을 저장합니다.

## 주요 API

| Method | URL | 설명 |
| --- | --- | --- |
| POST | `/api/auth/signup` | 회원가입 |
| POST | `/api/auth/login` | 로그인 및 JWT 발급 |
| GET | `/api/users/me` | 내 정보 조회 |
| GET | `/api/users/me/skills` | 내 기술 스택 조회 |
| POST | `/api/users/me/skills` | 내 기술 스택 추가 |
| DELETE | `/api/users/me/skills/{skillId}` | 내 기술 스택 삭제 |
| GET | `/api/skills` | 전체 기술 목록 조회 |
| GET | `/api/portfolios/me` | 내 포트폴리오 조회 |
| POST | `/api/portfolios` | 포트폴리오 생성 |
| PUT | `/api/portfolios/{id}` | 포트폴리오 수정 |
| DELETE | `/api/portfolios/{id}` | 포트폴리오 삭제 |
| GET | `/api/projects/me` | 내 프로젝트 조회 |
| POST | `/api/projects` | 프로젝트 생성 |
| PUT | `/api/projects/{id}` | 프로젝트 수정 |
| DELETE | `/api/projects/{id}` | 프로젝트 삭제 |
| GET | `/api/jobs` | 채용공고 목록 조회 |
| GET | `/api/jobs/{jobId}/match` | 단일 공고 매칭률 조회 |
| GET | `/api/jobs/matches` | 전체 공고 매칭률 조회 |
| GET | `/api/jobs/crawl-status` | 자동 수집 상태 조회 |
| POST | `/api/ai-review/full` | Gemini AI 진단 및 첨삭 |
| POST | `/api/admin/jobs` | 관리자 공고 생성 |
| PUT | `/api/admin/jobs/{id}` | 관리자 공고 수정 |
| DELETE | `/api/admin/jobs/{id}` | 관리자 공고 삭제 |
| GET | `/api/admin/users` | 관리자 사용자 목록 조회 |

## 주요 백엔드 파일

- `PortfolioBackendApplication.java`: Spring Boot 시작 지점, 스케줄링 활성화
- `config/SecurityConfig.java`: Spring Security, CORS, 권한 설정
- `security/JwtUtil.java`: JWT 생성 및 검증
- `security/JwtAuthenticationFilter.java`: 요청 토큰 검증 및 SecurityContext 등록
- `config/DataSeeder.java`: 테스트 계정, 기본 기술, 샘플 데이터 생성
- `entity/`: JPA 엔티티
- `repository/`: Spring Data JPA Repository
- `controller/AuthController.java`: 회원가입, 로그인 API
- `controller/PortfolioController.java`: 포트폴리오 API
- `controller/ProjectController.java`: 프로젝트 API
- `controller/JobController.java`: 채용공고, 매칭률, 수집 상태 API
- `controller/AiReviewController.java`: Gemini AI 첨삭 API
- `service/JobKoreaCrawlerService.java`: 잡코리아 공고 수집 및 파싱
- `service/JobService.java`: 공고 저장, 중복 처리, 매칭률 계산
- `service/AiReviewService.java`: Gemini 요청, 응답 파싱, AI 첨삭 결과 생성
- `scheduler/JobKoreaAutoCrawler.java`: 서버 실행 후 자동 수집 스케줄
- `exception/GlobalExceptionHandler.java`: 공통 예외 응답 처리

## 주요 프론트엔드 파일

- `src/App.jsx`: 라우팅, 로그인 상태, 공통 데이터 로딩
- `src/api.js`: 백엔드 API 호출 모듈
- `src/pages/Login.jsx`: 로그인 화면
- `src/pages/Signup.jsx`: 회원가입 화면
- `src/pages/Main.jsx`: 대시보드 화면
- `src/pages/JobList.jsx`: 채용공고 목록 및 자동 수집 상태 화면
- `src/components/JobMap.jsx`: 공고 위치 지도 표시
- `src/pages/Resume.jsx`: 포트폴리오 작성, PDF 내보내기, AI 첨삭 화면
- `src/components/Header.jsx`: 상단 메뉴 및 AI 첨삭 진입 버튼
- `src/components/Footer.jsx`: 하단 메뉴 및 AI 첨삭 진입 버튼
- `src/assets/backend-developer-card.png`: 대시보드 추천 공고 이미지

## 기본 데이터

서버 실행 시 H2 메모리 DB에 기본 데이터가 생성됩니다.

- USER: `user@test.com / user1234`
- ADMIN: `admin@test.com / admin1234`
- 기본 기술: Java, Spring Boot, JPA, Spring Security, REST API, React, JavaScript, HTML, CSS, TypeScript, Next.js, MySQL, H2, PostgreSQL, Redis, GitHub, Figma, Docker, Linux, CI/CD, AWS
- 샘플 프로젝트: 도서 대여 관리 시스템, 포트폴리오 관리 시스템, 팀 프로젝트 협업 대시보드, Docker 배포 실습 랩
- 샘플 공고: 백엔드, 프론트엔드, 풀스택, 주니어 웹, React TypeScript, Spring Security, DevOps, 클라우드 풀스택 인턴

## 검증 명령

### Backend

```powershell
cd backend
gradlew.bat test
```

### Frontend

```powershell
cd frontend
npm run build
```

확인한 항목:

- 백엔드 컴파일 및 테스트 성공
- 프론트엔드 프로덕션 빌드 성공
- 로그인 후 이력서 화면 접근
- 서버 시작 후 자동 수집 상태 정상
- 채용공고 38개 표시
- 잡코리아 원문 공고 링크 표시
- 채용공고 매칭률 계산
- PDF 내보내기 버튼 표시
- Gemini AI 첨삭 실행
- AI 진단 결과 표시
- 첨삭 예시본 표시
- 첨삭본 적용 시 자기소개와 Markdown 입력값 변경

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
