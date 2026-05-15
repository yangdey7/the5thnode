export const roles = ["candidate", "institution", "employer", "admin"] as const;

export type Role = (typeof roles)[number];

export const credentialStatuses = ["active", "revoked", "expired", "reissued"] as const;
export const consentStatuses = ["pending", "approved", "rejected", "expired", "revoked"] as const;
export const verificationStatuses = ["valid", "revoked", "expired", "not_found"] as const;
export const applicationStatuses = ["pending", "reviewed", "accepted", "rejected"] as const;
export const jobStatuses = ["active", "closed"] as const;

export type CredentialStatus = (typeof credentialStatuses)[number];
export type ConsentStatus = (typeof consentStatuses)[number];
export type VerificationStatus = (typeof verificationStatuses)[number];
export type ApplicationStatus = (typeof applicationStatuses)[number];
export type JobStatus = (typeof jobStatuses)[number];
export type UserStatus = "active" | "disabled";
export type InstitutionStatus = "pending" | "approved" | "rejected";

export type User = {
  id: string;
  ndiId: string;
  name: string;
  email: string | null;
  phone?: string | null;
  role: Role;
  status: UserStatus;
  organization?: string;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type NdiLoginSession = {
  sessionId: string;
  mode: "ndi" | "mock";
  status: "pending" | "approved" | "expired";
  proofRequestThreadId: string;
  proofRequestURL: string;
  deepLinkURL: string | null;
  expiresAt: string;
  qrPayload: string;
  qrCodeDataUrl: string;
  webhookSubscribed: boolean;
  demoUser: {
    ndiId: string;
    name: string;
    role: Role;
  } | null;
  holderDid?: string;
  error?: string;
  auth?: AuthResponse;
};

export type Resume = {
  id: string;
  candidateId: string;
  fileName: string;
  mimeType: string;
  size: number;
  summary: string | null;
  skills: string[];
  createdAt: string;
  updatedAt: string;
};

export type Credential = {
  id: string;
  candidateId: string;
  institutionId: string;
  issuedById: string | null;
  title: string;
  credentialType: string;
  courseName: string | null;
  description: string | null;
  grade: string | null;
  gpa: string | null;
  status: CredentialStatus;
  hash: string;
  qrUrl: string;
  verificationUrl: string;
  issuedAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  revokedReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Job = {
  id: string;
  employerId: string;
  title: string;
  company: string;
  location: string | null;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minGpa: string | null;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
};

export type Application = {
  id: string;
  jobId: string;
  candidateId: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
};

export type ApplicationWithJob = {
  application: Application;
  job: Job;
};

export type ConsentRequest = {
  id: string;
  employerId: string;
  candidateId: string;
  jobId: string;
  requestType: string;
  message: string | null;
  status: ConsentStatus;
  requestedAt: string;
  respondedAt: string | null;
  revokedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Institution = {
  id: string;
  userId: string | null;
  ndiId: string;
  name: string;
  status: InstitutionStatus;
  createdAt: string;
  updatedAt: string;
};

export type VerificationLog = {
  id: string;
  credentialId: string | null;
  hash: string | null;
  result: VerificationStatus;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

export type PublicCredentialVerification = {
  valid: boolean;
  result: VerificationStatus;
  status: CredentialStatus | "not_found";
  credential: null | {
    id: string;
    title: string;
    credentialType: string;
    courseName: string | null;
    candidateName: string;
    institutionName: string;
    issuedAt: string;
    expiresAt: string | null;
    hash: string;
    verificationUrl: string;
  };
};

export type MatchedCandidate = {
  candidateId: string;
  anonymousDisplayCode: string;
  skills: string[];
  credentialTitles: string[];
  matchScore: number;
  requiredSkillMatches: string[];
  preferredSkillMatches: string[];
  verificationStatus: VerificationStatus;
  consentStatus: ConsentStatus | null;
  hasApprovedConsent: boolean;
  profile?: {
    name: string;
    ndiId: string;
    email: string | null;
    phone: string | null;
    resumeSummary: string | null;
    credentials: Array<{
      id: string;
      title: string;
      credentialType: string;
      status: CredentialStatus;
      issuedAt: string;
    }>;
  };
};

export type MatchedJob = {
  job: Job;
  matchScore: number;
  requiredSkillMatches: string[];
  preferredSkillMatches: string[];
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
