export type UserRole = "candidate" | "institution" | "employer" | "admin";

export type UserStatus = "active" | "disabled";

export type InstitutionStatus = "pending" | "approved" | "rejected";

export type CredentialStatus = "active" | "revoked" | "expired" | "reissued";

export type VerificationResult = "valid" | "revoked" | "expired" | "not_found";

export type ConsentStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "expired"
  | "revoked";

export type ApplicationStatus =
  | "pending"
  | "reviewed"
  | "accepted"
  | "rejected";

export type JobStatus = "active" | "closed";

export type EmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "internship"
  | "temporary";

export type Skill = {
  name: string;
  category: string;
  confidence?: number;
};

export type ApiResponse<T> = {
  data: T | null;
  error: null | {
    message: string;
    code: string;
  };
};

export interface AuthUser {
  id: string;
  ndiId: string;
  name: string;
  role: UserRole;
  email?: string | null;
  phone?: string | null;
  status: UserStatus;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface CredentialHashInput {
  credentialId: string;
  candidateId: string;
  candidateNdiId: string;
  institutionId: string;
  title: string;
  credentialType: string;
  issuedAt: string;
  createdAt: string;
  salt: string;
}

export interface PublicCredentialVerification {
  valid: boolean;
  result: VerificationResult;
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
}

export interface MatchedCandidate {
  candidateId: string;
  anonymousDisplayCode: string;
  displayCode?: string;
  skills: string[];
  credentialTitles: string[];
  matchScore: number;
  requiredSkillMatches: string[];
  preferredSkillMatches: string[];
  verificationStatus: VerificationResult;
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
}
