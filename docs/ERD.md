# ERD 및 테이블 설명

```mermaid
erDiagram
    USERS ||--o{ PORTFOLIO : owns
    USERS ||--o{ PROJECT : owns
    USERS ||--o{ USER_SKILL : has
    PORTFOLIO ||--o{ PROJECT : contains
    PROJECT ||--o{ PROJECT_SKILL : uses
    SKILL ||--o{ PROJECT_SKILL : mapped
    SKILL ||--o{ USER_SKILL : mapped
    JOB_POST ||--o{ JOB_SKILL : requires
    SKILL ||--o{ JOB_SKILL : mapped

    USERS {
      bigint id PK
      string email
      string password
      string name
      string role
    }
    PORTFOLIO {
      bigint id PK
      bigint user_id FK
      string title
      text introduction
      text markdown_content
      boolean is_public
    }
    PROJECT {
      bigint id PK
      bigint user_id FK
      bigint portfolio_id FK
      string title
      text description
      text role_description
      date start_date
      date end_date
      string github_url
      string deploy_url
    }
    SKILL {
      bigint id PK
      string name
      string category
    }
    USER_SKILL {
      bigint id PK
      bigint user_id FK
      bigint skill_id FK
      string level
    }
    PROJECT_SKILL {
      bigint id PK
      bigint project_id FK
      bigint skill_id FK
    }
    JOB_POST {
      bigint id PK
      string title
      string company_name
      string position
      text description
    }
    JOB_SKILL {
      bigint id PK
      bigint job_post_id FK
      bigint skill_id FK
      string required_level
    }
```

`MatchResult`는 발표용 단순화를 위해 별도 테이블에 저장하지 않고 API 요청 시 실시간 계산한다.
