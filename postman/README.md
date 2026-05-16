# DrukCred Backend Phase 2 Postman

Most compatible import:

- `drukcred-backend-phase2-basic.postman_collection.json`

This is a flat collection with no scripts and no environment file. After each login request, copy the returned `token` into the matching collection variable.

Scripted import:

- `drukcred-backend-phase2.single-file.postman_collection.json`

This one file includes collection variables and saves tokens automatically when your Postman version supports collection scripts.

Alternative import:

- `drukcred-backend-phase2.postman_collection.json`
- `drukcred-backend-phase2.postman_environment.json`

If you use the alternative import, select the `DrukCred Backend Phase 2 Local` environment before sending requests.

## Start The Backend

From the repo root:

```powershell
docker compose up -d postgres
bun run db:migrate
bun run db:seed
bun run dev:api
```

The collection uses:

```text
http://localhost:4000/api
```

## Recommended Test Order

Run folders in order:

1. `00 Setup`
2. `01 Users And Admin`
3. `02 Credentials`
4. `03 Resumes`
5. `04 Jobs And Applications`
6. `05 Matching`
7. `06 Consent`

The login requests save JWTs into environment variables automatically. Create/list requests also save IDs such as `credentialId`, `jobId`, `applicationId`, `resumeId`, and `consentRequestId`.

`07 Optional Cleanup` mutates records by revoking consent and credentials. Run it only after the main happy path.

For `Upload Resume PDF`, open that request manually in Postman and choose a local PDF file for the `resume` form-data field before sending.
