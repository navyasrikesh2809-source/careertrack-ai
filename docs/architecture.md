# CareerTrack AI Architecture

## System boundaries

```mermaid
flowchart LR
    Browser[Browser]
    subgraph Frontend[React single-page application]
        Pages[Route pages and forms]
        Client[Typed Axios API client]
        Token[Session-scoped access token]
        Pages --> Client
        Token --> Client
    end
    subgraph Backend[FastAPI application]
        Routes[Versioned API routes]
        Auth[JWT authentication and ownership dependencies]
        Schemas[Pydantic validation]
        Services[Feature services]
        Repositories[SQLAlchemy repositories]
        Routes --> Auth
        Routes --> Schemas
        Routes --> Services
        Services --> Repositories
    end
    DB[(PostgreSQL)]
    Files[Private resume storage]
    Provider[Optional SMTP and AI providers]
    Browser --> Pages
    Client -->|HTTPS JSON and multipart| Routes
    Repositories --> DB
    Services --> Files
    Services --> Provider
```

The frontend is an API client, not a trusted security boundary. The backend owns authorization, data validation, private-file access, persistence, and provider credentials. Alembic migrations manage schema changes; application startup does not create database tables.

## Request and data flow

1. A user signs in or registers. Passwords are Argon2 hashes; the API issues a short-lived signed JWT.
2. The browser retains the access token in `sessionStorage` and attaches it to API requests. A `401` clears the token and triggers the authentication-expired flow.
3. FastAPI validates request data with Pydantic and resolves the authenticated user through a dependency.
4. Routes invoke feature services; repositories query SQLAlchemy models with owner-scoped filters.
5. Uploaded resumes are checked for PDF type, size, and signature, parsed, stored privately, and represented by owner-scoped database metadata.
6. AI provider responses are validated against typed output models before report persistence. Development/test environments can use an explicitly labeled deterministic mock; production requires the configured provider.
7. Dashboard and activity endpoints aggregate records for the current user in SQL; the frontend renders those responses without inventing account data.

## Backend structure

- `backend/app/api/`: versioned FastAPI router and route handlers.
- `backend/app/core/`: configuration, authentication/security utilities, and logging.
- `backend/app/db/`: engine, session dependency, metadata, and database health check.
- `backend/app/models/`: SQLAlchemy entities and relationship mappings.
- `backend/app/repositories/`: reusable SQL queries.
- `backend/app/schemas/`: request and response contracts.
- `backend/app/services/`: business rules, resume storage/parsing, and AI provider integration.
- `backend/alembic/`: versioned database migrations.
- `backend/tests/`: API, isolation, model, and workflow tests.

## Frontend structure

- `frontend/src/pages/`: public pages and authenticated feature screens.
- `frontend/src/components/` and `layouts/`: shared controls and application shells.
- `frontend/src/context/`: authenticated user and session state.
- `frontend/src/services/`: Axios client and typed feature API calls.
- `frontend/src/schemas/`: client-side Zod validation.
- `frontend/e2e/`: Playwright browser workflow.

The Vite build embeds only `VITE_API_URL` and `VITE_API_PREFIX`; these are public routing values, not secret storage.

## Data isolation and security

- Every private API route requires a valid access token and obtains its owner ID from the token, never from a client-supplied owner field.
- Private-resource list, read, update, and delete queries filter by that owner. Non-owned IDs return not found.
- Foreign keys, cascade rules, and composite owner relationships prevent invalid cross-account links at the database layer.
- Resume downloads perform ownership checks before reading a private storage object. Public resume URLs are not returned.
- CORS is restricted to configured browser origins. Security headers are added by the backend and static web server.
- SMTP, database, Supabase service-role, signing, and LLM credentials stay in server environment variables.
- Authentication rate limiting is process-local; multi-worker deployments require a shared limiter.

## Storage and external services

PostgreSQL is the source of truth for users, profiles, applications, resume metadata, reports, interview practice, and notifications. Resume bytes are stored in a private Supabase bucket when configured. Development can use `backend/storage/resumes/`; that directory is excluded from Git. Production should use durable private storage rather than an ephemeral container filesystem.

SMTP is optional in local development; password recovery shows a clearly labeled local reset flow when SMTP is unavailable. Live AI is configured through `LLM_API_KEY`, `LLM_MODEL`, and optionally `LLM_BASE_URL`. In production, an absent provider key is an explicit configuration error rather than a silent mock.

## Runtime and delivery

- `docker-compose.yml` runs PostgreSQL, the API, and an Nginx-served SPA with health checks and persistent local volumes.
- The backend image applies Alembic migrations before starting Uvicorn.
- `.github/workflows/tests.yml` verifies migrations against PostgreSQL and runs backend, frontend, browser, audit, and build checks.
- `render.yaml` describes the backend container service; `frontend/vercel.json` supports SPA routing.
- See [deployment instructions](deployment.md), [API reference](api-documentation.md), and the [database schema](database-schema.md).
