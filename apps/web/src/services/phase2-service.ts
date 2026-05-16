import { api } from "@/lib/api";
import type {
  Application,
  ApplicationWithJob,
  Credential,
  DegreeRequest,
  DegreeRequestStatus,
  DegreeRequestType,
  GradeCountry,
  GradeScale,
  Job,
  MatchedCandidate,
  MatchedJob,
  NdiCredentialClaimSession,
  Resume,
  User,
} from "@/types";

export type IssueCredentialInput = {
  candidateNdiId: string;
  title: string;
  credentialType: string;
  courseName: string;
  gpa: string;
  cgpa: string;
  grade: string;
  description: string;
  issuedAt: string;
  expiresAt: string | null;
};

export type CreateJobInput = {
  title: string;
  description: string;
  location: string;
  employmentType: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minimumGpa: string | null;
};

export type CreateDegreeRequestInput = {
  requestType: DegreeRequestType;
  programName: string;
  sourceInstitution?: string | null;
  sourceDegreeTitle?: string | null;
  targetCredentialTitle: string;
  gradingCountry?: GradeCountry | null;
  gradingScale?: GradeScale | null;
  gradeValue?: string | null;
  notes?: string | null;
};

export function uploadResume(file: File) {
  const body = new FormData();
  body.append("file", file);

  return api<Resume>("/resumes/upload", {
    method: "POST",
    body,
  });
}

export function fetchMyResumes() {
  return api<Resume[]>("/resumes/me");
}

export function fetchMyCredentials() {
  return api<Credential[]>("/credentials/me");
}

export function searchCandidateByNdiId(ndiId: string) {
  return api<Pick<User, "id" | "ndiId" | "name" | "role" | "status">>(
    `/users/search?ndiId=${encodeURIComponent(ndiId)}`,
  );
}

export function issueCredential(input: IssueCredentialInput) {
  return api<Credential>("/credentials", {
    method: "POST",
    body: input,
  });
}

export function fetchIssuedCredentials() {
  return api<Credential[]>("/credentials/issued");
}

export function createJob(input: CreateJobInput) {
  return api<Job>("/jobs", {
    method: "POST",
    body: input,
  });
}

export function fetchJobs() {
  return api<Job[]>("/jobs");
}

export function fetchCandidateJobMatches() {
  return api<MatchedJob[]>("/matching/me/jobs");
}

export function fetchJobMatches(jobId: string) {
  return api<MatchedCandidate[]>(`/matching/jobs/${jobId}/candidates`);
}

export function applyToJob(jobId: string) {
  return api<Application>(`/jobs/${jobId}/apply`, {
    method: "POST",
  });
}

export function fetchMyApplications() {
  return api<ApplicationWithJob[]>("/applications/me");
}

export function createDegreeRequest(input: CreateDegreeRequestInput) {
  return api<DegreeRequest>("/degree-requests", {
    method: "POST",
    body: input,
  });
}

export function fetchMyDegreeRequests() {
  return api<DegreeRequest[]>("/degree-requests/me");
}

export function fetchPendingDegreeRequests() {
  return api<DegreeRequest[]>("/degree-requests/pending");
}

export function updateDegreeRequestStatus(
  id: string,
  status: Extract<DegreeRequestStatus, "approved" | "rejected">,
) {
  return api<DegreeRequest>(`/degree-requests/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function startDegreeRequestNdiClaim(requestId: string) {
  return api<NdiCredentialClaimSession>(
    `/degree-requests/${requestId}/ndi-claim`,
    {
      method: "POST",
    },
  );
}

export function fetchDegreeRequestNdiClaimSession(sessionId: string) {
  return api<NdiCredentialClaimSession>(
    `/degree-requests/ndi-claim/${sessionId}`,
  );
}
