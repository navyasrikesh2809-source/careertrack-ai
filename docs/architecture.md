# CareerTrack AI Architecture

## 1. System Overview

CareerTrack AI uses a React single-page application, a FastAPI REST API, PostgreSQL, and private object storage. The backend is the security and AI integration boundary: all database access, ownership checks, file validation, and third-party API calls are performed there.

```text
Browser
  |
  | HTTPS / JSON
  v
React + TypeScript + Vite
  |
  | REST API + access token
  v
FastAPI
  |- Pydantic validation
  |- Service/repository layers
  |- Authentication and authorization
  |- Resume text extraction
  |- Structured AI provider integration
  |
  +--> PostgreSQL
  |
  +--> Private object storage
  |
  +--> External AI provider
```

## 2. Backend Structure

- `app/api/`: versioned HTTP routes and dependency injection.
- `app/core/`: configuration, security, exceptions, and application settings.
- `app/models/`: SQLAlchemy database entities.
- `app/schemas/`: Pydantic request, response, and AI output contracts.
- `app/services/`: business logic and AI/storage integrations.
- `app/repositories/`: database query operations.
- `app/db/`: engine, session, migrations, and seed utilities.
- `tests/`: unit, integration, security, and API tests.

## 3. Frontend Structure

- `components/`: reusable accessible UI controls and feature components.
- `pages/`: route-level page implementations.
- `layouts/`: public and authenticated shell layouts.
- `hooks/`: reusable client-side behavior.
- `services/`: typed Axios API clients.
- `context/`: authentication and application-wide state.
- `types/`: shared TypeScript contracts.
- `utils/`: focused utility functions.

## 4. Data and Security

PostgreSQL is the source of truth for application records and dashboard analytics. Supabase-compatible private storage holds uploaded resumes; database records contain only storage keys, metadata, and ownership identifiers.

Every private route will:

1. Require an authenticated principal.
2. Validate the requested resource belongs to that principal.
3. Return consistent validation and authorization errors.
4. Keep secrets in backend environment variables.

Passwords will be hashed with Argon2. Access tokens and password-reset secrets will expire and will never be committed to source control.

## 5. AI Integration

AI calls will be isolated behind backend services and validated with Pydantic schemas. Provider credentials remain server-side. AI output will be saved only after validation and will be presented as assistance rather than a guaranteed hiring outcome.

Development can use a clearly identified mock implementation when credentials are unavailable. The mock must not be described as a live provider integration.

## 6. Deployment

- Vite frontend: Vercel.
- FastAPI backend: Render or another container-compatible host.
- PostgreSQL: Supabase or managed PostgreSQL.
- CI: GitHub Actions.
- Local development: Docker Compose.
- CORS and API base URLs: environment variables.
