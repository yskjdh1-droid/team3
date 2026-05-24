# API 요약

공통 응답:

```json
{
  "success": true,
  "data": {},
  "message": "요청이 성공했습니다."
}
```

인증:

| Method | URL | 설명 |
| --- | --- | --- |
| POST | `/api/auth/signup` | 회원가입 |
| POST | `/api/auth/login` | JWT 로그인 |
| GET | `/api/users/me` | 내 정보 조회 |

포트폴리오/프로젝트:

| Method | URL | 설명 |
| --- | --- | --- |
| POST | `/api/portfolios` | 포트폴리오 생성 |
| GET | `/api/portfolios/me` | 내 포트폴리오 목록 |
| GET | `/api/portfolios/{id}` | 포트폴리오 상세 |
| PUT | `/api/portfolios/{id}` | 포트폴리오 수정 |
| DELETE | `/api/portfolios/{id}` | 포트폴리오 삭제 |
| POST | `/api/projects` | 프로젝트 생성 |
| GET | `/api/projects/me` | 내 프로젝트 목록 |
| GET | `/api/projects/{id}` | 프로젝트 상세 |
| PUT | `/api/projects/{id}` | 프로젝트 수정 |
| DELETE | `/api/projects/{id}` | 프로젝트 삭제 |

기술 스택/채용공고:

| Method | URL | 설명 |
| --- | --- | --- |
| GET | `/api/skills` | 전체 기술 목록 |
| GET | `/api/users/me/skills` | 내 기술 목록 |
| POST | `/api/users/me/skills` | 내 기술 추가 |
| DELETE | `/api/users/me/skills/{skillId}` | 내 기술 삭제 |
| GET | `/api/jobs` | 채용공고 목록 |
| GET | `/api/jobs/{id}` | 채용공고 상세 |
| GET | `/api/jobs/{id}/match` | 단일 공고 매칭률 |
| GET | `/api/jobs/matches` | 전체 공고 매칭률 |

관리자:

| Method | URL | 설명 |
| --- | --- | --- |
| GET | `/api/admin/users` | 사용자 목록 |
| POST | `/api/admin/jobs` | 채용공고 등록 |
| PUT | `/api/admin/jobs/{id}` | 채용공고 수정 |
| DELETE | `/api/admin/jobs/{id}` | 채용공고 삭제 |
