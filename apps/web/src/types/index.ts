export const roles = ["candidate", "institution", "employer", "admin"] as const;

export type Role = (typeof roles)[number];

export const credentialStatuses = ["verified", "pending", "revoked", "expired"] as const;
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
  organization?: string;
};

export type NavItem = {
  label: string;
  href: string;
  slug: string;
};

export type DashboardSection = {
  title: string;
  eyebrow: string;
  description: string;
};

export function getRoleDashboardPath(role: Role, section?: string) {
  const basePath = `/${role}`;

  return section && section !== "dashboard" ? `${basePath}?section=${section}` : basePath;
}
