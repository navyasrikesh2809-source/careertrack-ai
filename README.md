# CareerTrack AI

CareerTrack AI is a production-oriented job application and career management platform for job seekers. It centralizes application tracking, resume management, AI-assisted resume and job-description analysis, interview preparation, and career analytics.

## Milestone 1: Project Initialization

This milestone establishes the monorepo structure and implementation architecture. Application dependencies and executable modules are intentionally not initialized until their milestones.

## Milestone 2: Frontend Design and Routing

The React and TypeScript frontend is initialized with Vite and Tailwind CSS. It includes public and protected route groups, responsive public/application layouts, mobile navigation, reusable loading/error/empty states, and route screens for the planned product modules.

```powershell
cd frontend
npm install
npm run dev
```

Production build:

```powershell
cd frontend
npm run build
```

No authentication, database, or AI functionality is simulated in this milestone. Protected application routes intentionally redirect to sign-in until authentication is implemented.

## Milestone 3: FastAPI Backend Setup

The backend provides the application shell and versioned API foundation under `/api/v1`. It is not yet connected to PostgreSQL or external services.

### Backend requirements

- Windows 10 or 11
- Python 3.10 or newer
- PowerShell

### Backend setup

```powershell
cd backend
py -3.10 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Start the server:

```powershell
cd backend
.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Documentation is available at `http://127.0.0.1:8000/docs`; OpenAPI JSON is at `/openapi.json`.

### Backend endpoints

- `GET /` - API information
- `GET /api/v1/health` - liveness status
- `GET /api/v1/health/ready` - readiness and dependency status

The readiness endpoint returns `503` until database, object storage, and AI dependencies are configured. This is intentional and indicates that application process readiness differs from dependency readiness.

### Backend tests

```powershell
cd backend
.venv\Scripts\Activate.ps1
python -m pytest -q
```

Tests cover startup, root, liveness, readiness, not-found and validation responses, CORS configuration, and Pydantic settings validation.

## Milestone 4: PostgreSQL Integration and Database Models

The backend now defines nine SQLAlchemy models, database session dependency injection, Alembic migrations, and a database-aware readiness check. To start the local PostgreSQL service, copy the root `.env.example` to `.env`, change its placeholder database password, and run from the repository root:

```powershell
docker compose up -d postgres
```

Configure the same credentials in `backend/.env` (copy `backend/.env.example` and update `DATABASE_URL`), then from `backend` run:

```powershell
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m pytest -v
```

The tests use SQLite in memory for reproducible model, relationship, foreign-key isolation, cascade, and connection checks. A live PostgreSQL server is required to verify PostgreSQL connectivity and apply the migration against that server. See [database schema documentation](docs/database-schema.md).

## Repository Structure

```text
careertrack-ai/
  frontend/
    src/
      components/
      pages/
      layouts/
      hooks/
      services/
      context/
      types/
      utils/
    public/
  backend/
    app/
      api/
      core/
      models/
      schemas/
      services/
      repositories/
      db/
    tests/
  docs/
    architecture.md
    database-schema.md
    api-documentation.md
    screenshots/
  .github/workflows/
  docker-compose.yml
  .env.example
  .gitignore
  README.md
```

The current repository root represents the `careertrack-ai/` directory.

## Local Setup

Copy the environment template when implementation begins:

```powershell
Copy-Item .env.example .env
```

Never commit `.env` or real API credentials.

## Architecture

See [architecture documentation](docs/architecture.md) for system boundaries, technology choices, security design, and milestone guidance.

## Development Milestones

- [x] 1. Project initialization and architecture
- [x] 2. Frontend design and routing
- [x] 3. FastAPI backend setup
- [ ] 4. PostgreSQL integration and database models (models, migration, and SQLite tests implemented; live PostgreSQL verification pending)
- [ ] 5. Authentication and security
- [ ] 6. Job application management
- [ ] 7. Resume management
- [ ] 8. AI resume analyzer
- [ ] 9. Interview preparation and job analyzer
- [ ] 10. Dashboard and analytics
- [ ] 11. Automated testing and bug fixing
- [ ] 12. Docker, CI/CD and deployment
- [ ] 13. Documentation and portfolio preparation
