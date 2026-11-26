# Deployment

## Local Docker Compose

Install Docker Desktop, then copy `.env.example` to `.env` at the repository root. Set a random `SECRET_KEY` and replace the local PostgreSQL password consistently in `POSTGRES_PASSWORD`, `DATABASE_URL`, and `DATABASE_URL_DOCKER`. `DATABASE_URL` is used when running the API directly on the host; `DATABASE_URL_DOCKER` points the container to the Compose database service. Keep both database URLs' credentials URL-encoded if they contain reserved URL characters.

Generate a signing key with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Start the database, API, and frontend:

```powershell
docker compose up --build
```

Compose waits for PostgreSQL, runs `alembic upgrade head` before starting FastAPI, and serves the React single-page app through Nginx. Health checks use `/api/v1/health` for the API process and `/health` for Nginx. Open `http://localhost:5173`; FastAPI's development docs are at `http://localhost:8000/docs`. Uploaded local resumes persist in the `resume_data` volume; PostgreSQL data persists in `postgres_data`.

Stop the services without deleting user data:

```powershell
docker compose down
```

`docker compose down -v` deletes the named database and resume volumes; use it only when intentionally resetting local data.

## Render API

The root `render.yaml` describes a Docker web service built from `backend/`. Connect the repository in Render and supply:

- `DATABASE_URL`: managed PostgreSQL URL, for example Supabase PostgreSQL.
- `CORS_ORIGINS`: comma-separated exact production frontend origins.
- `FRONTEND_URL`: production frontend origin.
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`: required for persistent private resume storage. Keep the bucket private and never add the service-role key to frontend environment variables.
- `LLM_API_KEY`, `LLM_MODEL`, and optionally `LLM_BASE_URL`: required for live AI analysis in production. Without a key, production returns a configuration error instead of using the development mock.
- SMTP settings: required for password-reset email in production.

Render generates `SECRET_KEY` using its managed secret generation. The image applies database migrations before starting the API, and Render checks `/api/v1/health`.

## Vercel frontend

Set the Vercel project root to `frontend/`. The checked-in `frontend/vercel.json` sends client-side routes to `index.html`. Set these build environment variables:

- `VITE_API_URL`: HTTPS origin of the deployed Render API, without `/api/v1`.
- `VITE_API_PREFIX`: `/api/v1`.

Add the deployed Vercel origin (and any intentional preview origins) to the backend's `CORS_ORIGINS`. Rebuild after changing Vite variables because they are embedded into the static bundle at build time.

## GitHub Actions

`.github/workflows/tests.yml` runs backend tests and Alembic migrations against a PostgreSQL service, plus frontend dependency audit, tests, and production build. Keep production credentials in the hosting provider's secret manager; the workflow's database credentials are disposable test-only values.

## Production checklist

- Use HTTPS for the frontend, API, and database connection.
- Use a unique random `SECRET_KEY`; do not reuse the development key.
- Configure exact CORS origins, SMTP, private Supabase Storage, and an LLM provider.
- Use a managed PostgreSQL database with backups and restrict network access.
- Use a private Supabase bucket and configure retention/deletion policies for resume files.
- The authentication rate limiter is process-local; use a shared store before deploying multiple API workers.
- Keep API and frontend environment variables separate; never expose database, SMTP, storage-service, or LLM credentials through `VITE_*`.
