# CareerTrack AI Database Schema

CareerTrack AI uses PostgreSQL through SQLAlchemy 2.x. Alembic owns the schema changes; application startup does not create tables automatically. All IDs are integer primary keys and all user-owned records include a required `user_id`.

## Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o| PROFILES : has
    USERS ||--o{ JOBS : owns
    USERS ||--o{ APPLICATIONS : tracks
    JOBS o|--o{ APPLICATIONS : references
    USERS ||--o{ RESUMES : owns
    USERS ||--o{ AI_REPORTS : owns
    RESUMES o|--o{ AI_REPORTS : analyzes
    JOBS o|--o{ AI_REPORTS : analyzes
    USERS ||--o{ INTERVIEW_QUESTIONS : saves
    USERS ||--o{ PRACTICE_SESSIONS : practices
    USERS ||--o{ NOTIFICATIONS : receives

    USERS {
        int id PK
        string email UK
        string hashed_password
        boolean is_active
        boolean is_verified
        datetime created_at
        datetime updated_at
    }
    PROFILES {
        int id PK
        int user_id FK,UK
        string full_name
        string target_role
        string experience_level
        string location
        string links
    }
    JOBS {
        int id PK
        int user_id FK
        string title
        string company
        text description
        string location
        string employment_type
        decimal salary_min
        decimal salary_max
        string job_url
    }
    APPLICATIONS {
        int id PK
        int user_id FK
        int job_id FK
        string job_title
        string company_name
        string status
        datetime application_date
        datetime interview_at
        text notes
    }
    RESUMES {
        int id PK
        int user_id FK
        string file_name
        string storage_path
        text extracted_text
        int file_size
        boolean is_primary
    }
    AI_REPORTS {
        int id PK
        int user_id FK
        int resume_id FK
        int job_id FK
        string report_type
        string target_role
        json content
        text feedback
    }
    INTERVIEW_QUESTIONS {
        int id PK
        int user_id FK
        string category
        string experience_level
        text question
        text suggested_answer
        text explanation
        boolean is_saved
    }
    PRACTICE_SESSIONS {
        int id PK
        int user_id FK
        string role
        string category
        decimal score
        boolean is_completed
        datetime started_at
        datetime completed_at
    }
    NOTIFICATIONS {
        int id PK
        int user_id FK
        string title
        text message
        string type
        boolean is_read
    }
```

An optional `job_id`, `resume_id`, or `interview_at` may be null. `applications.status` is constrained to `Wishlist`, `Applied`, `Assessment`, `Interview`, `Selected`, `Rejected`, or `Withdrawn`.

## Tables

| Table | Purpose and notable fields |
| --- | --- |
| `users` | Account identity, unique indexed email, password hash, active/verified flags. |
| `profiles` | Optional one-to-one profile with name, contact details, role preferences, experience level, and public links. |
| `jobs` | User-owned parsed or manually recorded job listing metadata and salary range. |
| `applications` | A user's tracking record and snapshot of a job listing, with status, dates, notes, and optional source job. |
| `resumes` | User-owned resume metadata and extracted text; file bytes live in private object storage. |
| `ai_reports` | Structured JSON and/or text feedback associated with a user and optional resume and job. |
| `interview_questions` | Saved practice questions, suggested answers, explanations, and category. |
| `practice_sessions` | Role/category practice session, score, completion state, and timing. |
| `notifications` | User-owned in-app message with notification type and read state. |

All tables have creation/update timestamps. Indexes support unique email lookup, ownership filtering, application status, and application-date queries. Foreign keys cascade when a user is deleted. Composite owner foreign keys ensure an application or report cannot reference another user's job or resume, even if a caller supplies a guessed record ID. The `profiles.user_id` uniqueness constraint enforces one profile per account.

## Local PostgreSQL and migrations

From the repository root, copy `.env.example` to `.env`, change the local PostgreSQL password consistently in `POSTGRES_PASSWORD`, `DATABASE_URL`, and `DATABASE_URL_DOCKER`. The checked-in values are placeholders for local development only. Generate a `SECRET_KEY` as shown below because Compose validates all configured services even when only PostgreSQL is started. Then run:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
# Put the generated value in SECRET_KEY in the root .env file.
docker compose up -d postgres
Set-Location backend
python -m pip install -r requirements-dev.txt
python -m alembic upgrade head
python -m pytest -v
```

The backend reads `DATABASE_URL` from `backend/.env` when launched from the `backend` directory. Never commit `.env` or use the example password outside local development. To inspect current migration state, run `python -m alembic current` from `backend`.
