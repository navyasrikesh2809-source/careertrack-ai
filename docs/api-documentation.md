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

List endpoints support pagination, search, status filtering, sorting, and user-level authorization.

## Resumes

- `GET /api/v1/resumes`
- `POST /api/v1/resumes`
- `GET /api/v1/resumes/{id}`
- `DELETE /api/v1/resumes/{id}`

## AI

- `POST /api/v1/ai/analyze-resume`
- `POST /api/v1/ai/analyze-job`
- `POST /api/v1/ai/generate-interview-questions`

## Dashboard

- `GET /api/v1/dashboard/statistics`
- `GET /api/v1/dashboard/activity`

## Cross-Cutting Behavior

- Swagger documentation at `/docs` in development.
- Consistent status codes and JSON error bodies.
- Ownership checks on every private resource.
- Rate limiting on authentication and AI endpoints.
- CORS allowlist loaded from environment configuration.
- Password hashes use Argon2; JWT signing uses the `SECRET_KEY` environment variable.
- Authentication endpoints have process-local, per-IP rate limits. Configure a shared rate-limit store before using multiple backend workers.
