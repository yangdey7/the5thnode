export const roles = ["candidate", "institution", "employer", "admin"] as const;

export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  candidate: "Candidate",
  institution: "Institution",
  employer: "Employer",
  admin: "Admin"
};

export const credentialStatuses = ["active", "revoked", "expired", "reissued"] as const;
export const consentStatuses = ["pending", "approved", "rejected", "expired", "revoked"] as const;
export const verificationStatuses = ["valid", "revoked", "expired", "not_found"] as const;

export type CredentialStatus = (typeof credentialStatuses)[number];
export type ConsentStatus = (typeof consentStatuses)[number];
export type VerificationStatus = (typeof verificationStatuses)[number];

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export function getRoleDashboardPath(role: Role) {
  return `/dashboard/${role}` as const;
}

