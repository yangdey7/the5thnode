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

- Candidate: `Dorji Sonam`, `1234`
- Institution: `Royal Thimphu College`, `NDI-INST-001`
- Employer: `Bhutan Tech Solutions`, `NDI-EMP-001`
- Admin: `System Admin`, `NDI-ADMIN-001`

Use `POST /api/auth/mock-login` with `ndiId`, `name`, and `role`.

Example request body:

```json
{
  "ndiId": "1234",
  "name": "Dorji Sonam",
  "role": "candidate"
}
```

## Foundation endpoints

- `GET /api/health` confirms the API process is running.
- `GET /api/health/ready` confirms the API process can reach PostgreSQL.
- `POST /api/auth/mock-login` creates or updates a mock NDI user and returns a JWT.
- `GET /api/auth/me` returns the current user when called with `Authorization: Bearer <token>`.

## Phase 2 endpoints

Use `Authorization: Bearer <token>` for every route below unless noted.

### Users and auth

- `GET /api/users/candidates?query=Karma` searches candidates for institution/admin users.
- `GET /api/users/ndi/:ndiId` finds one user by NDI ID for institution/admin users.

### Resumes

- `POST /api/resumes/upload` uploads a candidate resume PDF as multipart form data with field name `resume`.
- `GET /api/resumes/me` lists the logged-in candidate's resumes.
- `GET /api/resumes/:id` returns a resume when the requester is allowed to view it.

### Credentials

- `POST /api/credentials` issues a credential as an institution/admin user and generates a SHA-256 mock blockchain hash plus QR data URL.
- `GET /api/credentials/me` lists the logged-in candidate's credentials.
- `GET /api/credentials/issued` lists credentials issued by the logged-in institution, or all credentials for admin.
- `GET /api/credentials/:id` returns one credential when the requester is allowed to view it.
- `POST /api/credentials/:id/revoke` revokes a credential as the issuing institution/admin.

### Jobs and applications

- `POST /api/jobs` creates a job as an employer/admin user.
- `GET /api/jobs` lists jobs.
- `GET /api/jobs/mine` lists jobs owned by the logged-in employer, or all jobs for admin.
- `GET /api/jobs/:id` returns one job.
- `PATCH /api/jobs/:id` updates a job as the owner/admin.
- `POST /api/jobs/:id/apply` applies to an active job as a candidate.
- `GET /api/applications/me` lists applications visible to the logged-in user.
- `GET /api/applications/jobs/:jobId` lists applications for one employer-owned job.
- `GET /api/applications/:id` returns one visible application.
- `PATCH /api/applications/:id/status` updates an application status as the job owner/admin.

### Matching and verification

- `GET /api/matching/jobs/:jobId/candidates` returns matched candidates for an employer-owned job.
- `GET /api/matching/me/jobs` returns matched jobs for the logged-in candidate.
- `GET /api/verify/:credentialId` publicly verifies a credential by ID without authentication.
- `POST /api/verify/hash` publicly verifies a credential by hash without authentication.

## Phase 3 endpoints

Phase 3 adds role-aware dashboard summaries so the frontend can hydrate each dashboard with one backend call.

Use `Authorization: Bearer <token>` for every dashboard route.

- `GET /api/dashboard/me` returns the dashboard summary for the logged-in user's role.
- `GET /api/dashboard/candidate` returns candidate metrics, recent credentials, resumes, applications, consent requests, and matched jobs.
- `GET /api/dashboard/institution` returns institution metrics plus recent issued credentials.
- `GET /api/dashboard/employer` returns employer metrics plus recent jobs, applications, consent requests, and top matches for the latest job.
- `GET /api/dashboard/admin` returns admin metrics plus recent users, institutions, credentials, jobs, applications, consent requests, and verification logs.

## Phase 1 status

- Express TypeScript API runs on Bun.
- PostgreSQL is configured through `DATABASE_URL`.
- Drizzle schema lives in `src/db/schema.ts`.
- SQL migration lives in `drizzle/0000_initial.sql`.
- Seed script lives in `src/db/seed.ts`.
- JWT authentication and role authorization middleware live in `src/middleware/auth.ts`.
- API Dockerfile lives at `apps/api/Dockerfile`.
