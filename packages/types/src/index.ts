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

export type DegreeRequestStatus = "pending" | "approved" | "rejected";

export type DegreeRequestType = "degree" | "degree_conversion";

export type GradeCountry = "india" | "canada" | "australia";

export type GradeScale =
  | "india_10_point_cgpa"
  | "india_4_point_gpa"
  | "india_percentage"
  | "canada_4_point_gpa"
  | "canada_letter_grade"
  | "canada_percentage"
  | "australia_7_point_gpa"
  | "australia_wam_percentage"
  | "australia_percentage";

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

export interface DegreeRequest {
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
}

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

export interface NdiCredentialClaimSession {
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
  displayName?: string;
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
