# CareerTrack AI

CareerTrack AI is a full-stack career management workspace for job seekers. It brings application tracking, private resume management, AI-assisted analysis, interview practice, notifications, and career analytics together in one account.

> **Portfolio links:** [Deployment guide](#deployment) · [GitHub repository](https://github.com/navyasrikesh2809-source/project) · [Screenshots](#screenshots)

## Why CareerTrack AI?

Job searches scatter application details, resume versions, interview notes, and feedback across spreadsheets and documents. CareerTrack AI gives job seekers one private place to manage that information, see progress, and prepare for their next step. AI feedback is advisory and does not guarantee interviews or employment.

## Screenshots

Add screenshots from a deployed instance under `docs/screenshots/` when portfolio captures are available.

## Features

- **Authentication and profiles:** Argon2 password hashing, signed JWT sessions, logout revocation, password recovery, account settings, and profile editing.
- **Application tracking:** Create, search, filter, sort, paginate, edit, and delete applications; interview scheduling and status changes can create notifications.
- **Resume manager:** Upload PDF files up to 5 MB, extract text, set one primary resume, view metadata, download securely, and delete.
- **Resume analyzer:** Get validated structured feedback on skills, experience, education, gaps, formatting, and learning areas. Reports are saved privately.
- **Interview preparation:** Generate role- and category-specific questions, reveal suggested answers and explanations, save questions, and log practice sessions.
- **Job-description analyzer:** Separate excerpts verified from the supplied job description from AI-generated advisory skill-gap suggestions.
- **Dashboard:** View SQL-backed application statistics, monthly activity, status charts, upcoming interviews, and recent activity.
- **Notifications:** View account-owned notifications, mark individual notifications read, or mark all read.
- **Privacy by design:** Every private API query is scoped to the signed-in user; resources that belong to another account are not exposed.

## Technology

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Zod, Recharts |
| Backend | Python 3.11+, FastAPI, Pydantic, SQLAlchemy, Alembic |
| Data | PostgreSQL, SQLite for isolated automated tests |
| Files | Private Supabase Storage or a private local development directory |
| AI | Configurable OpenAI-compatible provider; labeled deterministic development fallback |
| Quality and delivery | Pytest, Vitest, React Testing Library, Playwright, Docker Compose, GitHub Actions |

## Architecture

```mermaid
flowchart LR
    Browser[Browser] -->|HTTPS / JSON, bearer token| Web[React + TypeScript]
    Web -->|API requests| API[FastAPI]
    API --> Auth[Authentication and ownership checks]
    API --> Services[Feature services and validation]
    Services --> DB[(PostgreSQL)]
    Services --> Storage[Private resume storage]
    Services --> LLM[Optional AI provider]
    API --> Docs[OpenAPI documentation]
```

The browser never connects directly to PostgreSQL, private files, SMTP, or the AI provider. The API validates requests, applies ownership rules, and keeps service credentials on the server. See [architecture details](docs/architecture.md) and the [complete ER diagram and table descriptions](docs/database-schema.md).

## Repository layout

```text
.
├── backend/
│   ├── app/                 # API routes, core config, models, schemas, services, repositories
│   ├── alembic/             # Versioned database migrations
│   ├── tests/               # Backend and API tests
│   ├── Dockerfile
│   └── requirements*.txt
├── frontend/
│   ├── src/                 # React pages, components, context, schemas, API clients
│   ├── e2e/                 # Playwright product workflow
│   ├── Dockerfile
│   └── vercel.json
├── docs/                    # Architecture, API, database, deployment guides
├── .github/workflows/       # CI checks
├── docker-compose.yml
├── render.yaml
└── README.md
```

## Run locally with Docker Compose

### Prerequisites

- Docker Desktop with Compose
- A random application signing key

Copy the example environment file and edit the local-only values:

```powershell
Copy-Item .env.example .env
notepad .env
```

Set `SECRET_KEY` to a new random value (the following prints one), and replace the example database password consistently in `POSTGRES_PASSWORD`, `DATABASE_URL`, and `DATABASE_URL_DOCKER`:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Start PostgreSQL, apply Alembic migrations, and launch the API and frontend:

```powershell
docker compose up --build
```

Open the frontend at `http://localhost:5173`, the API at `http://localhost:8000`, and interactive API docs at `http://localhost:8000/docs`. Compose health checks wait for the database and application. PostgreSQL data and locally stored resumes are persisted in named volumes.

Stop without deleting saved data:

```powershell
docker compose down
```

`docker compose down -v` deletes the local database and resume volumes.

### Run the backend and frontend separately

Start the PostgreSQL service using the root `.env` above:

```powershell
docker compose up -d postgres
```

In another PowerShell terminal, configure and run the backend:

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
# Edit backend\.env with the same PostgreSQL credentials and a generated SECRET_KEY.
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In a third terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

The frontend defaults to the API at `http://localhost:8000/api/v1`. Never put backend secrets in a `VITE_*` variable.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | `development`, `test`, or `production`; production never silently uses the AI mock. |
| `DATABASE_URL` | PostgreSQL URL for a backend process running on the host. |
| `DATABASE_URL_DOCKER` | Local Compose URL using the internal `postgres` service name. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Local Compose PostgreSQL credentials. |
| `SECRET_KEY` | Random backend-only signing key used for JWTs. |
| `CORS_ORIGINS` | Comma-separated exact browser origins allowed by the API. |
| `SMTP_*` | SMTP connection and sender settings for password-reset email. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Private remote resume storage; never expose the service-role key to the browser. |
| `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL` | Optional OpenAI-compatible AI provider settings. |
| `VITE_API_URL`, `VITE_API_PREFIX` | Public API origin and prefix embedded in the frontend build; contain no secrets. |

When AI credentials are absent in development and tests, a clearly labeled deterministic mock supports local workflows. In production, AI requests require a configured provider. If Supabase credentials are both unset, development uses a private local directory; a partial Supabase configuration is an error. Production deployments should configure private Supabase Storage for persistent resume files.

See [`.env.example`](.env.example), [`backend/.env.example`](backend/.env.example), and the [deployment guide](docs/deployment.md) for all settings.

## API overview

All endpoints are under `/api/v1`. Swagger UI is available at `/docs` in development.

| Resource | Routes |
| --- | --- |
| Authentication and profile | `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/me`, `/profile` |
| Applications | `/applications` and `/applications/{id}` |
| Resumes | `/resumes`, `/resumes/{id}`, `/resumes/{id}/download`, `/resumes/{id}/primary` |
| AI and reports | `/ai/analyze-resume`, `/ai/analyze-job`, `/ai/generate-interview-questions`, `/ai/reports` |
| Interview preparation | `/interviews/questions`, `/interviews/sessions` |
| Dashboard | `/dashboard/statistics`, `/dashboard/activity` |
| Notifications | `/notifications`, `/notifications/{id}/read`, `/notifications/read-all` |

See the detailed request, response, filtering, and ownership behavior in [API documentation](docs/api-documentation.md).

## Tests and checks

Run backend tests from `backend/`:

```powershell
python -m pytest -v
python -m pip_audit -r requirements-dev.txt
```

Run frontend checks from `frontend/`:

```powershell
npm test
npm run lint
npm run build
npm audit --audit-level=moderate
npm run test:e2e
```

The browser workflow covers registration, sign-out/sign-in, creating and updating an application, uploading a resume, generating a report, and verifying dashboard data. Playwright downloads Chromium once per machine with `npx playwright install chromium`.

GitHub Actions runs backend tests and Alembic migrations against PostgreSQL, frontend tests, the browser workflow, a frontend dependency audit, and a production build.

## Deployment

- **API:** Render Docker service, with database migrations run before server startup.
- **Frontend:** Vercel static deployment with SPA route rewrites.
- **Database:** Managed PostgreSQL (for example, Supabase PostgreSQL).
- **Resume files:** Private Supabase Storage bucket for persistent production storage.
- **AI:** Server-side OpenAI-compatible provider configuration.

Configure production secrets in the hosting providers, set exact CORS origins, and use HTTPS. The authentication rate limiter is process-local; use shared rate-limit storage before scaling to multiple API workers. Follow [docs/deployment.md](docs/deployment.md).

## Development checklist

- [x] Milestones 1–5: foundation, frontend shell, PostgreSQL models/migrations, authentication, and security
- [x] Milestone 6: application CRUD, filtering, owner isolation, notifications
- [x] Milestone 7: private resume upload, parsing, download, and primary selection
- [x] Milestone 8: structured resume analysis and private report history
- [x] Milestone 9: interview questions, practice sessions, and job-description analysis
- [x] Milestone 10: SQL-backed dashboard, charts, activity, and notifications
- [x] Milestone 11: backend/frontend tests, Playwright workflow, dependency checks
- [x] Milestone 12: Docker, Compose, CI, Render, Vercel, deployment guide
- [x] Milestone 13: architecture/API/database docs, portfolio README, final configuration review

## Publish your project

After reviewing the staged changes and setting up your GitHub remote:

```powershell
git add .
git commit -m "Complete CareerTrack AI milestones 6 through 13"
git push origin <your-branch>
```

Replace the portfolio links at the top after publishing the repository and deploying the application. Do not commit `.env`, resume files, local databases, or generated test artifacts.
