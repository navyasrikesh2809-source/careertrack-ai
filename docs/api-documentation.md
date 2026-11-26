# CareerTrack AI API Plan

The API uses the `/api/v1` prefix, JSON request and response bodies, Pydantic validation, and consistent HTTP errors.

## Authentication

- `POST /api/v1/auth/register` - create an account and profile; returns a bearer token
- `POST /api/v1/auth/login` - validate credentials and return a bearer token
- `POST /api/v1/auth/logout` - revoke the current bearer token
- `POST /api/v1/auth/forgot-password` - send reset email or return a development-only reset token
- `POST /api/v1/auth/reset-password` - consume a one-time reset token
- `GET /api/v1/auth/me` - return the authenticated account

## Profile

- `GET /api/v1/profile`
- `PUT /api/v1/profile`

Profile requests require a valid bearer token and can read or update only the current user's profile.

## Applications

- `GET /api/v1/applications`
- `POST /api/v1/applications`
- `GET /api/v1/applications/{id}`
- `PUT /api/v1/applications/{id}`
- `DELETE /api/v1/applications/{id}`

Every endpoint requires a bearer token. Responses only include records belonging to the authenticated user; requesting, updating, or deleting another user's ID returns `404`.

The list endpoint supports `page` (1-based, default `1`), `page_size` (default `20`, maximum `100`), `search` (job title or company), `status` (`Wishlist`, `Applied`, `Assessment`, `Interview`, `Selected`, `Rejected`, or `Withdrawn`), and `sort_order` (`asc` or `desc`, by application date). It returns `items`, `total`, `page`, `page_size`, and `pages`.

Create and update accept job title, company, job description, location, employment type, salary range, application date, status, job URL, notes, interview date/time, and an optional linked `job_id`. A linked job must belong to the same user. The API adds a notification when an interview is scheduled and when an application transitions to `Interview` or `Selected`.

## Resumes

- `GET /api/v1/resumes`
- `POST /api/v1/resumes`
- `GET /api/v1/resumes/{id}`
- `GET /api/v1/resumes/{id}/download`
- `PATCH /api/v1/resumes/{id}/primary`
- `DELETE /api/v1/resumes/{id}`

Resume endpoints require authentication and return or modify only resumes owned by the current user; unknown or other-user IDs return `404`. Uploads accept PDFs up to 5 MB, validate the PDF signature, and extract selectable text. Downloads stream the private file after an ownership check; public file URLs are never returned. The primary-resume flag is unique per user. Configure both `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` with a private `SUPABASE_STORAGE_BUCKET` to use Supabase Storage; when both credentials are unset, development uses `backend/storage/resumes/`, which is excluded from Git.

## AI

- `POST /api/v1/ai/analyze-resume`
- `POST /api/v1/ai/analyze-job`
- `POST /api/v1/ai/generate-interview-questions`
- `GET /api/v1/ai/reports`
- `GET /api/v1/ai/reports/{id}`

`POST /api/v1/ai/analyze-resume` accepts multipart form data with a `target_role` and exactly one source: an owned `resume_id` or an inline PDF `file`. Analysis output is validated against a structured schema containing extracted and technical skills, experience, education, potential gaps, suggestions, formatting feedback, and learning areas. Reports are persisted and scoped to their owner. Every report includes an advisory-not-a-hiring-guarantee disclaimer. Configure `LLM_API_KEY`, `LLM_MODEL`, and optionally `LLM_BASE_URL` for the OpenAI-compatible provider; without a key, development/test uses an explicitly labeled, deterministic development mock, while production returns `503`.

Interview generation accepts `target_role`, `experience_level`, a supported `category`, and `count` from 1 to 10. Generated question, suggested answer, and explanation fields are schema-validated. `POST/GET /api/v1/interviews/questions` saves and lists the authenticated user's questions; `POST/GET /api/v1/interviews/sessions` records and lists that user's practice history.

`POST /api/v1/ai/analyze-job` accepts multipart `job_description` and an optional owned `resume_id`. Verified requirement excerpts are extracted from the provided description; AI skill-gap suggestions are stored separately and remain advisory. The report is saved to `ai_reports` and can be retrieved through the owner-scoped report endpoints.

## Dashboard

- `GET /api/v1/dashboard/statistics`
- `GET /api/v1/dashboard/activity`

Dashboard endpoints use the current user's records only. Statistics include application totals, submitted applications (all statuses except Wishlist), interviews scheduled in the future, offers, rejected applications, offer/submission success rate, offer/interview-stage conversion rate, status breakdown, six-month application trends, and six-month activity by record type. Activity includes the next five upcoming interviews and the ten most recent application, resume, report, or practice-session events.

## Notifications

- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/{id}/read`
- `PATCH /api/v1/notifications/read-all`

Notifications and read updates are scoped to the authenticated user. The list response contains up to 100 most recent records and the total unread count.

## Cross-Cutting Behavior

- Swagger documentation at `/docs` in development.
- Consistent status codes and JSON error bodies.
- Ownership checks on every private resource.
- Rate limiting on authentication and AI endpoints.
- CORS allowlist loaded from environment configuration.
- Password hashes use Argon2; JWT signing uses the `SECRET_KEY` environment variable.
- Authentication endpoints have process-local, per-IP rate limits. Configure a shared rate-limit store before using multiple backend workers.
