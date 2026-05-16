import cors from "cors";
import express from "express";
import helmet from "helmet";

import { env } from "./config/env";
import { pool } from "./db";
import { adminRouter } from "./modules/admin/routes";
import { applicationsRouter } from "./modules/applications/routes";
import { authRouter } from "./modules/auth/routes";
import { consentRouter } from "./modules/consent/routes";
import { credentialsRouter } from "./modules/credentials/routes";
import { dashboardRouter } from "./modules/dashboard/routes";
import { degreeRequestsRouter } from "./modules/degree-requests/routes";
import { jobsRouter } from "./modules/jobs/routes";
import { matchingRouter } from "./modules/matching/routes";
import { resumesRouter } from "./modules/resumes/routes";
import { usersRouter } from "./modules/users/routes";
import { verificationRouter } from "./modules/verification/routes";
import { asyncHandler, errorHandler, notFoundHandler } from "./middleware/error";
import { authRateLimit, verifyRateLimit } from "./middleware/rateLimit";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "drukcred-api",
    timestamp: new Date().toISOString(),
  });
});

app.get(
  "/api/health/ready",
  asyncHandler(async (_req, res) => {
    await pool.query("select 1");

    res.json({
      status: "ready",
      service: "drukcred-api",
      database: "ok",
      timestamp: new Date().toISOString(),
    });
  }),
);

app.use("/api/auth", authRateLimit, authRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/users", usersRouter);
app.use("/api/resumes", resumesRouter);
app.use("/api/credentials", credentialsRouter);
app.use("/api/degree-requests", degreeRequestsRouter);
app.use("/api/verify", verifyRateLimit, verificationRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/applications", applicationsRouter);
app.use("/api/matching", matchingRouter);
app.use("/api/consent-requests", consentRouter);
app.use("/api/admin", adminRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  console.log(`DrukCred API listening on http://localhost:${env.PORT}`);
});

function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
