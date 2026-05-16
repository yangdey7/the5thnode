import { and, desc, eq } from "drizzle-orm";

import type { MatchedCandidate, VerificationResult } from "@drukcred/types";

import { db } from "../db";
import {
  consentRequests,
  credentials,
  jobs,
  resumes,
  users,
} from "../db/schema";
import { ApiError } from "../middleware/error";
import { resolveVerificationResult } from "./verification.service";

function overlapScore(candidateSkills: string[], targetSkills: string[]) {
  if (targetSkills.length === 0) {
    return { score: 1, matches: [] };
  }

  const candidateSkillSet = new Set(
    candidateSkills.map((skill) => skill.toLowerCase()),
  );
  const matches = targetSkills.filter((skill) =>
    candidateSkillSet.has(skill.toLowerCase()),
  );

  return {
    score: matches.length / targetSkills.length,
    matches,
  };
}

function credentialRelevanceScore(credentialTitles: string[], jobText: string) {
  if (credentialTitles.length === 0) {
    return 0;
  }

  const normalizedJobText = jobText.toLowerCase();
  const matchingCredentials = credentialTitles.filter((title) =>
    title
      .toLowerCase()
      .split(/\s+/)
      .some((word) => word.length > 3 && normalizedJobText.includes(word)),
  );

  return matchingCredentials.length > 0 ? 1 : 0.4;
}

function uniqueValues(values: string[]) {
  return Array.from(new Set(values));
}

function maxCredentialGpa(candidateCredentials: Array<{ gpa: string | null }>) {
  const gpas = candidateCredentials
    .map((credential) => (credential.gpa ? Number(credential.gpa) : null))
    .filter((value): value is number => value !== null && !Number.isNaN(value));

  return gpas.length > 0 ? Math.max(...gpas) : null;
}

export async function getMatchesForJob(
  jobId: string,
  employerId: string,
  isAdmin = false,
) {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);

  if (!job) {
    throw new ApiError(404, "Job not found", "job_not_found");
  }

  if (!isAdmin && job.employerId !== employerId) {
    throw new ApiError(403, "Only the job owner can view matches", "forbidden");
  }

  const candidates = await db
    .select()
    .from(users)
    .where(eq(users.role, "candidate"));
  const matches: MatchedCandidate[] = [];

  for (const candidate of candidates) {
    const [latestResume] = await db
      .select()
      .from(resumes)
      .where(eq(resumes.candidateId, candidate.id))
      .orderBy(desc(resumes.createdAt))
      .limit(1);

    const candidateCredentials = await db
      .select()
      .from(credentials)
      .where(eq(credentials.candidateId, candidate.id));

    const candidateSkills = latestResume?.skills ?? [];
    const required = overlapScore(candidateSkills, job.requiredSkills);
    const preferred = overlapScore(candidateSkills, job.preferredSkills);
    const credentialTitles = uniqueValues(
      candidateCredentials.map((credential) => credential.title),
    );
    const credentialScore = credentialRelevanceScore(
      credentialTitles,
      `${job.title} ${job.description} ${job.requiredSkills.join(" ")}`,
    );

    const minGpa = job.minGpa ? Number(job.minGpa) : null;
    const candidateGpa = maxCredentialGpa(candidateCredentials);
    const gpaScore =
      minGpa === null || (candidateGpa !== null && candidateGpa >= minGpa)
        ? 1
        : 0;

    const matchScore = Math.round(
      required.score * 60 +
        preferred.score * 20 +
        credentialScore * 15 +
        gpaScore * 5,
    );

    const [latestConsent] = await db
      .select()
      .from(consentRequests)
      .where(
        and(
          eq(consentRequests.employerId, employerId),
          eq(consentRequests.candidateId, candidate.id),
          eq(consentRequests.jobId, job.id),
        ),
      )
      .orderBy(desc(consentRequests.createdAt))
      .limit(1);

    const hasApprovedConsent = latestConsent?.status === "approved";
    const verificationStatus =
      resolveCandidateVerificationStatus(candidateCredentials);

    matches.push({
      candidateId: candidate.id,
      anonymousDisplayCode: `CAND-${candidate.id.slice(0, 8).toUpperCase()}`,
      displayName: candidate.name,
      skills: candidateSkills,
      credentialTitles,
      matchScore,
      requiredSkillMatches: required.matches,
      preferredSkillMatches: preferred.matches,
      verificationStatus,
      consentStatus: latestConsent?.status ?? null,
      hasApprovedConsent,
      profile: hasApprovedConsent
        ? {
            name: candidate.name,
            ndiId: candidate.ndiId,
            email: candidate.email,
            phone: candidate.phone,
            resumeSummary: latestResume?.summary ?? null,
            credentials: candidateCredentials.map((credential) => ({
              id: credential.id,
              title: credential.title,
              credentialType: credential.credentialType,
              status: credential.status,
              issuedAt: credential.issuedAt.toISOString(),
            })),
          }
        : undefined,
    });
  }

  return matches.sort((left, right) => right.matchScore - left.matchScore);
}

export async function getMatchingJobsForCandidate(candidateId: string) {
  const openJobs = await db
    .select()
    .from(jobs)
    .where(eq(jobs.status, "active"));
  const [latestResume] = await db
    .select()
    .from(resumes)
    .where(eq(resumes.candidateId, candidateId))
    .orderBy(desc(resumes.createdAt))
    .limit(1);
  const candidateCredentials = await db
    .select()
    .from(credentials)
    .where(eq(credentials.candidateId, candidateId));

  const candidateSkills = latestResume?.skills ?? [];
  const credentialTitles = uniqueValues(
    candidateCredentials.map((credential) => credential.title),
  );
  const candidateGpa = maxCredentialGpa(candidateCredentials);

  return openJobs
    .map((job) => {
      const required = overlapScore(candidateSkills, job.requiredSkills);
      const preferred = overlapScore(candidateSkills, job.preferredSkills);
      const credentialScore = credentialRelevanceScore(
        credentialTitles,
        `${job.title} ${job.description}`,
      );
      const minGpa = job.minGpa ? Number(job.minGpa) : null;
      const gpaScore =
        minGpa === null || (candidateGpa !== null && candidateGpa >= minGpa)
          ? 1
          : 0;
      const matchScore = Math.round(
        required.score * 60 +
          preferred.score * 20 +
          credentialScore * 15 +
          gpaScore * 5,
      );

      return {
        job,
        matchScore,
        requiredSkillMatches: required.matches,
        preferredSkillMatches: preferred.matches,
      };
    })
    .sort((left, right) => right.matchScore - left.matchScore);
}

function resolveCandidateVerificationStatus(
  candidateCredentials: Array<{
    status: string;
    hash: string;
    expiresAt: Date | null;
  }>,
): VerificationResult {
  const activeCredentials = candidateCredentials.filter(
    (credential) => resolveVerificationResult(credential) === "valid",
  );

  if (activeCredentials.length > 0) {
    return "valid";
  }

  if (
    candidateCredentials.some((credential) => credential.status === "revoked")
  ) {
    return "revoked";
  }

  if (candidateCredentials.some((credential) => credential.expiresAt)) {
    return "expired";
  }

  return "not_found";
}
