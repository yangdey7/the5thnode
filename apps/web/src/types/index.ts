export const roles = ["candidate", "institution", "employer", "admin"] as const;

export type Role = (typeof roles)[number];

export const credentialStatuses = ["active", "revoked", "expired", "reissued"] as const;
export const consentStatuses = ["pending", "approved", "rejected", "expired", "revoked"] as const;
export const verificationStatuses = ["valid", "revoked", "expired", "not_found"] as const;
export const applicationStatuses = ["pending", "reviewed", "accepted", "rejected"] as const;
export const jobStatuses = ["active", "closed"] as const;
export const degreeRequestStatuses = ["pending", "approved", "rejected"] as const;
export const degreeRequestTypes = ["degree", "degree_conversion"] as const;
export const gradeCountries = ["india", "canada", "australia"] as const;
export const gradeScales = [
  "india_10_point_cgpa",
  "india_4_point_gpa",
  "india_percentage",
  "canada_4_point_gpa",
  "canada_letter_grade",
  "canada_percentage",
  "australia_7_point_gpa",
  "australia_wam_percentage",
  "australia_percentage",
] as const;

export type CredentialStatus = (typeof credentialStatuses)[number];
export type ConsentStatus = (typeof consentStatuses)[number];
export type VerificationStatus = (typeof verificationStatuses)[number];
export type ApplicationStatus = (typeof applicationStatuses)[number];
export type JobStatus = (typeof jobStatuses)[number];
export type DegreeRequestStatus = (typeof degreeRequestStatuses)[number];
export type DegreeRequestType = (typeof degreeRequestTypes)[number];
export type GradeCountry = (typeof gradeCountries)[number];
export type GradeScale = (typeof gradeScales)[number];
export type UserStatus = "active" | "disabled";
export type InstitutionStatus = "pending" | "approved" | "rejected";
export type EmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "internship"
  | "temporary";

export type ApiResponse<T> = {
  data: T | null;
  error: null | {
    message: string;
    code: string;
  };
};

export type Skill = {
  name: string;
  category: string;
  confidence?: number;
};

export type User = {
  id: string;
  ndiId: string;
  name: string;
  email: string | null;
  phone?: string | null;
  role: Role;
  status: UserStatus;
  organization?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type NdiLoginSession = {
  sessionId: string;
  mode: "ndi";
  status: "pending" | "approved" | "expired" | "failed";
  proofRequestThreadId: string;
  proofRequestURL: string;
  deepLinkURL: string | null;
  expiresAt: string;
  qrPayload: string;
  qrCodeDataUrl: string;
  natsSubscribed: boolean;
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
  extractedSkills?: Skill[];
  createdAt: string;
  updatedAt: string;
};

export type Credential = {
  id: string;
  candidateId: string;
  candidateName?: string | null;
  institutionId: string;
  institutionName?: string | null;
  issuedById: string | null;
  title: string;
  credentialType: string;
  courseName: string | null;
  description: string | null;
  grade: string | null;
  gpa: string | null;
  cgpa?: string | null;
  status: CredentialStatus;
  hash: string;
  qrUrl: string;
  verificationUrl: string;
  schemaName?: string | null;
  schemaId?: string | null;
  schemaAttributes?: string[];
  isRevocable?: boolean;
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
  employmentType?: EmploymentType | string;
  minimumGpa?: string | null;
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

export type DegreeRequest = {
  id: string;
  candidateId: string;
  candidateName: string | null;
  candidateNdiId: string | null;
  institutionId: string;
  institutionName: string | null;
  reviewedById: string | null;
  requestType: DegreeRequestType;
  programName: string;
  sourceInstitution: string | null;
  sourceDegreeTitle: string | null;
  targetCredentialTitle: string;
  gradingCountry: GradeCountry | null;
  gradingScale: GradeScale | null;
  gradeValue: string | null;
  convertedPercentage: number | null;
  conversionFormula: string | null;
  notes: string | null;
  status: DegreeRequestStatus;
  ndiIssuanceState: "ready_for_academic_certificate" | null;
  requestedAt: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NdiCredentialClaimStatus =
  | "holder_did_pending"
  | "credential_offer_created"
  | "accepted"
  | "failed"
  | "expired";

export type NdiAcademicCertificateCredentialData = {
  "Issuer Name": string;
  "Student ID": number;
  "Student Name": string;
  "Title of Award": string;
  "College Name": string;
};

export type NdiCredentialClaimSession = {
  sessionId: string;
  degreeRequestId: string;
  status: NdiCredentialClaimStatus;
  proofRequestThreadId: string;
  proofRequestURL: string;
  proofQrCodeDataUrl: string;
  proofQrPayload: string;
  deepLinkURL: string | null;
  expiresAt: string;
  natsSubscribed: boolean;
  holderDID?: string;
  credInviteURL?: string;
  credInviteQrCodeDataUrl?: string;
  credentialOfferDeepLinkURL?: string | null;
  issueCredThreadId?: string;
  relationshipDid?: string;
  revocationId?: string;
  credentialData?: NdiAcademicCertificateCredentialData;
  error?: string;
};

export type ConsentRequest = {
  id: string;
  employerId: string;
  employerName?: string | null;
  candidateId: string;
  candidateName?: string | null;
  candidateNdiId?: string | null;
  jobId: string;
  jobTitle?: string | null;
  jobCompany?: string | null;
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
  displayName?: string;
  displayCode?: string;
  skills: string[];
  credentialTitles: string[];
  matchScore: number;
  requiredSkillMatches: string[];
  preferredSkillMatches: string[];
  verificationStatus: VerificationStatus;
  consentStatus: ConsentStatus | null;
  hasApprovedConsent: boolean;
  hasConsent?: boolean;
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
