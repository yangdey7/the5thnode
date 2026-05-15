import type { Request } from "express";
import { and, eq } from "drizzle-orm";

import type {
  PublicCredentialVerification,
  VerificationResult,
} from "@drukcred/types";

import { env } from "../config/env";
import { db } from "../db";
import {
  credentials,
  institutions,
  users,
  verificationLogs,
} from "../db/schema";
import { toIso } from "../utils/dates";

export function buildVerificationUrl(credentialId: string) {
  return `${env.FRONTEND_PUBLIC_URL.replace(/\/$/, "")}/verify/${credentialId}`;
}

export function resolveVerificationResult(credential: {
  status: string;
  hash: string | null;
  expiresAt: Date | null;
}): VerificationResult {
  if (!credential.hash) {
    return "not_found";
  }

  if (credential.status === "revoked") {
    return "revoked";
  }

  if (credential.expiresAt && credential.expiresAt.getTime() < Date.now()) {
    return "expired";
  }

  return "valid";
}

export async function verifyCredentialById(
  credentialId: string,
  req?: Request,
): Promise<PublicCredentialVerification> {
  const [row] = await db
    .select({
      credential: credentials,
      candidateName: users.name,
      institutionName: institutions.name,
    })
    .from(credentials)
    .innerJoin(users, eq(credentials.candidateId, users.id))
    .innerJoin(institutions, eq(credentials.institutionId, institutions.id))
    .where(eq(credentials.id, credentialId))
    .limit(1);

  if (!row) {
    await logVerification({
      credentialId,
      hash: null,
      result: "not_found",
      req,
    });

    return {
      valid: false,
      result: "not_found",
      status: "not_found",
      credential: null,
    };
  }

  const result = resolveVerificationResult(row.credential);

  await logVerification({
    credentialId: row.credential.id,
    hash: row.credential.hash,
    result,
    req,
  });

  return {
    valid: result === "valid",
    result,
    status: result === "valid" ? row.credential.status : result,
    credential: {
      id: row.credential.id,
      title: row.credential.title,
      credentialType: row.credential.credentialType,
      courseName: row.credential.courseName,
      candidateName: row.candidateName,
      institutionName: row.institutionName,
      issuedAt: row.credential.issuedAt.toISOString(),
      expiresAt: toIso(row.credential.expiresAt),
      hash: row.credential.hash,
      verificationUrl: row.credential.verificationUrl,
    },
  };
}

export async function verifyCredentialByHash(
  hash: string,
  req?: Request,
): Promise<PublicCredentialVerification> {
  const [row] = await db
    .select({ id: credentials.id })
    .from(credentials)
    .where(eq(credentials.hash, hash))
    .limit(1);

  if (!row) {
    await logVerification({
      credentialId: null,
      hash,
      result: "not_found",
      req,
    });

    return {
      valid: false,
      result: "not_found",
      status: "not_found",
      credential: null,
    };
  }

  return verifyCredentialById(row.id, req);
}

async function logVerification(input: {
  credentialId: string | null;
  hash: string | null;
  result: VerificationResult;
  req?: Request;
}) {
  await db.insert(verificationLogs).values({
    credentialId: input.credentialId,
    hash: input.hash,
    result: input.result,
    ipAddress: input.req?.ip,
    userAgent: input.req?.headers["user-agent"],
  });
}

export async function hasApprovedConsent(input: {
  employerId: string;
  candidateId: string;
  jobId?: string;
}) {
  const { consentRequests } = await import("../db/schema");
  const filters = [
    eq(consentRequests.employerId, input.employerId),
    eq(consentRequests.candidateId, input.candidateId),
    eq(consentRequests.status, "approved"),
  ];

  if (input.jobId) {
    filters.push(eq(consentRequests.jobId, input.jobId));
  }

  const [consent] = await db
    .select({ id: consentRequests.id })
    .from(consentRequests)
    .where(and(...filters))
    .limit(1);

  return Boolean(consent);
}
