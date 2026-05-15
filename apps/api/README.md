# DrukCred API

Backend MVP for mock NDI authentication, credential issuance, mock blockchain hashes, QR verification, resume skill extraction, job matching, consent, and admin views.

## Local setup

```powershell
bun install
docker compose up -d postgres
bun run db:migrate
bun run db:seed
bun run dev:api
```

API base URL:

```text
http://localhost:4000/api
```

Frontend should use:

```text
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

## Demo users

- Candidate: `Karma Dorji`, `NDI-CAND-001`
- Institution: `Royal Thimphu College`, `NDI-INST-001`
- Employer: `Bhutan Tech Solutions`, `NDI-EMP-001`
- Admin: `System Admin`, `NDI-ADMIN-001`

Use `POST /api/auth/mock-login` with `ndiId`, `name`, and `role`.

Example request body:

```json
{
  "ndiId": "NDI-CAND-001",
  "name": "Karma Dorji",
  "role": "candidate"
}
```

## Foundation endpoints

- `GET /api/health` confirms the API process is running.
- `POST /api/auth/mock-login` creates or updates a mock NDI user and returns a JWT.
- `GET /api/auth/me` returns the current user when called with `Authorization: Bearer <token>`.

## Phase 1 status

- Express TypeScript API runs on Bun.
- PostgreSQL is configured through `DATABASE_URL`.
- Drizzle schema lives in `src/db/schema.ts`.
- SQL migration lives in `drizzle/0000_initial.sql`.
- Seed script lives in `src/db/seed.ts`.
- JWT authentication and role authorization middleware live in `src/middleware/auth.ts`.
- API Dockerfile lives at `apps/api/Dockerfile`.
