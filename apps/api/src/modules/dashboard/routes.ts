import { desc, eq } from "drizzle-orm";
import { Router } from "express";

import { db } from "../../db";
import {
  applications,
  consentRequests,
  credentials,
  institutions,
  jobs,
  resumes,
  users,
  verificationLogs,
} from "../../db/schema";
import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";
import {
  getMatchesForJob,
  getMatchingJobsForCandidate,
} from "../../services/matching.service";

export const dashboardRouter = Router();

dashboardRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = requireUser(req);

    if (user.role === "candidate") {
      res.json(await buildCandidateDashboard(user.id));
      return;
    }

    if (user.role === "institution") {
      res.json(await buildInstitutionDashboard(user.id));
      return;
    }

    if (user.role === "employer") {
      res.json(await buildEmployerDashboard(user.id));
      return;
    }

    res.json(await buildAdminDashboard());
  }),
);

dashboardRouter.get(
  "/candidate",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    res.json(await buildCandidateDashboard(user.id));
  }),
);

dashboardRouter.get(
  "/institution",
  authenticate,
  authorize("institution"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    res.json(await buildInstitutionDashboard(user.id));
  }),
);

dashboardRouter.get(
  "/employer",
  authenticate,
  authorize("employer"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    res.json(await buildEmployerDashboard(user.id));
  }),
);

dashboardRouter.get(
  "/admin",
  authenticate,
  authorize("admin"),
  asyncHandler(async (_req, res) => {
    res.json(await buildAdminDashboard());
  }),
);

function groupCounts<T extends string>(values: T[]) {
  return values.reduce<Record<string, number>>((counts, value) => {
    counts[value] = (counts[value] ?? 0) + 1;
    return counts;
  }, {});
}

function latest<T>(items: T[], limit = 5) {
  return items.slice(0, limit);
}

async function buildCandidateDashboard(candidateId: string) {
  const [
    candidateCredentials,
    candidateResumes,
    candidateApplications,
    candidateConsentRequests,
    matchedJobs,
  ] = await Promise.all([
    db
      .select()
      .from(credentials)
      .where(eq(credentials.candidateId, candidateId))
      .orderBy(desc(credentials.issuedAt)),
    db
      .select()
      .from(resumes)
      .where(eq(resumes.candidateId, candidateId))
      .orderBy(desc(resumes.createdAt)),
    db
      .select({ application: applications, job: jobs })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(applications.candidateId, candidateId))
      .orderBy(desc(applications.createdAt)),
    db
      .select()
      .from(consentRequests)
      .where(eq(consentRequests.candidateId, candidateId))
      .orderBy(desc(consentRequests.createdAt)),
    getMatchingJobsForCandidate(candidateId),
  ]);

  return {
    role: "candidate",
    metrics: {
      credentials: groupCounts(
        candidateCredentials.map((credential) => credential.status),
      ),
      totalCredentials: candidateCredentials.length,
      totalResumes: candidateResumes.length,
      applications: groupCounts(
        candidateApplications.map((row) => row.application.status),
      ),
      pendingConsentRequests: candidateConsentRequests.filter(
        (request) => request.status === "pending",
      ).length,
      topMatchScore: matchedJobs[0]?.matchScore ?? 0,
    },
    credentials: latest(candidateCredentials),
    resumes: latest(candidateResumes),
    applications: latest(candidateApplications),
    consentRequests: latest(candidateConsentRequests),
    matchedJobs: latest(matchedJobs),
  };
}

async function buildInstitutionDashboard(userId: string) {
  const [institution] = await db
    .select()
    .from(institutions)
    .where(eq(institutions.userId, userId))
    .limit(1);

  if (!institution) {
    throw new ApiError(
      404,
      "Institution profile not found",
      "institution_not_found",
    );
  }

  const issuedCredentials = await db
    .select()
    .from(credentials)
    .where(eq(credentials.institutionId, institution.id))
    .orderBy(desc(credentials.issuedAt));
  const candidateIds = new Set(
    issuedCredentials.map((credential) => credential.candidateId),
  );

  return {
    role: "institution",
    institution,
    metrics: {
      totalIssuedCredentials: issuedCredentials.length,
      credentialStatuses: groupCounts(
        issuedCredentials.map((credential) => credential.status),
      ),
      candidatesCredentialed: candidateIds.size,
    },
    issuedCredentials: latest(issuedCredentials, 10),
  };
}

async function buildEmployerDashboard(employerId: string) {
  const employerJobs = await db
    .select()
    .from(jobs)
    .where(eq(jobs.employerId, employerId))
    .orderBy(desc(jobs.createdAt));
  const [employerApplications, employerConsentRequests] = await Promise.all([
    db
      .select({ application: applications, job: jobs })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(jobs.employerId, employerId))
      .orderBy(desc(applications.createdAt)),
    db
      .select()
      .from(consentRequests)
      .where(eq(consentRequests.employerId, employerId))
      .orderBy(desc(consentRequests.createdAt)),
  ]);
  const topMatches =
    employerJobs.length > 0
      ? await getMatchesForJob(employerJobs[0].id, employerId)
      : [];

  return {
    role: "employer",
    metrics: {
      totalJobs: employerJobs.length,
      activeJobs: employerJobs.filter((job) => job.status === "active").length,
      applications: groupCounts(
        employerApplications.map((row) => row.application.status),
      ),
      consentRequests: groupCounts(
        employerConsentRequests.map((request) => request.status),
      ),
      topMatches: topMatches.length,
    },
    jobs: latest(employerJobs, 10),
    applications: latest(employerApplications, 10),
    consentRequests: latest(employerConsentRequests, 10),
    topMatches: latest(topMatches, 10),
  };
}

async function buildAdminDashboard() {
  const [
    allUsers,
    allInstitutions,
    allCredentials,
    allJobs,
    allApplications,
    allConsentRequests,
    allVerificationLogs,
  ] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(institutions).orderBy(desc(institutions.createdAt)),
    db.select().from(credentials).orderBy(desc(credentials.issuedAt)),
    db.select().from(jobs).orderBy(desc(jobs.createdAt)),
    db.select().from(applications).orderBy(desc(applications.createdAt)),
    db.select().from(consentRequests).orderBy(desc(consentRequests.createdAt)),
    db
      .select()
      .from(verificationLogs)
      .orderBy(desc(verificationLogs.createdAt)),
  ]);

  return {
    role: "admin",
    metrics: {
      usersByRole: groupCounts(allUsers.map((user) => user.role)),
      usersByStatus: groupCounts(allUsers.map((user) => user.status)),
      institutionStatuses: groupCounts(
        allInstitutions.map((institution) => institution.status),
      ),
      credentialStatuses: groupCounts(
        allCredentials.map((credential) => credential.status),
      ),
      jobStatuses: groupCounts(allJobs.map((job) => job.status)),
      applicationStatuses: groupCounts(
        allApplications.map((application) => application.status),
      ),
      consentStatuses: groupCounts(
        allConsentRequests.map((request) => request.status),
      ),
      verificationResults: groupCounts(
        allVerificationLogs.map((log) => log.result),
      ),
    },
    users: latest(allUsers, 10),
    institutions: latest(allInstitutions, 10),
    credentials: latest(allCredentials, 10),
    jobs: latest(allJobs, 10),
    applications: latest(allApplications, 10),
    consentRequests: latest(allConsentRequests, 10),
    verificationLogs: latest(allVerificationLogs, 10),
  };
}
