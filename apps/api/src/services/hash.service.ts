import { createHash, randomBytes } from "node:crypto";

import { stableStringify } from "@drukcred/shared";
import type { CredentialHashInput } from "@drukcred/types";

export function createSalt() {
  return randomBytes(16).toString("hex");
}

export function hashCredentialInput(input: CredentialHashInput) {
  const canonicalPayload = stableStringify(input);
  const hash = createHash("sha256").update(canonicalPayload).digest("hex");
  return `sha256:${hash}`;
}

export function buildCredentialHashInput(
  input: CredentialHashInput,
): CredentialHashInput {
  return {
    credentialId: input.credentialId,
    candidateId: input.candidateId,
    candidateNdiId: input.candidateNdiId,
    institutionId: input.institutionId,
    title: input.title,
    credentialType: input.credentialType,
    issuedAt: input.issuedAt,
    createdAt: input.createdAt,
    salt: input.salt,
  };
}
