# CareerTrack AI API Plan

The API will use `/api` resource prefixes, JSON request and response bodies, Pydantic validation, and consistent HTTP errors.

## Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

## Profile

- `GET /api/profile`
- `PUT /api/profile`

## Applications

- `GET /api/applications`
- `POST /api/applications`
- `GET /api/applications/{id}`
- `PUT /api/applications/{id}`
- `DELETE /api/applications/{id}`

List endpoints support pagination, search, status filtering, sorting, and user-level authorization.

## Resumes

- `GET /api/resumes`
- `POST /api/resumes`
- `GET /api/resumes/{id}`
- `DELETE /api/resumes/{id}`

## AI

- `POST /api/ai/analyze-resume`
- `POST /api/ai/analyze-job`
- `POST /api/ai/generate-interview-questions`

## Dashboard

- `GET /api/dashboard/statistics`
- `GET /api/dashboard/activity`

## Cross-Cutting Behavior

- Swagger documentation at `/docs` in development.
- Consistent status codes and JSON error bodies.
- Ownership checks on every private resource.
- Rate limiting on authentication and AI endpoints.
- CORS allowlist loaded from environment configuration.
