import { apiRequest } from "@/services/api-client";
import type {
  ApplicationWithJob,
  ConsentRequest,
  Credential,
  Institution,
  Job,
  MatchedCandidate,
  MatchedJob,
  Resume,
  User,
  VerificationLog
} from "@/types";

export type CandidateDashboardData = {
  credentials: Credential[];
  resumes: Resume[];
  matchedJobs: MatchedJob[];
  applications: ApplicationWithJob[];
  consentRequests: ConsentRequest[];
};

export type InstitutionDashboardData = {
  issuedCredentials: Credential[];
};

export type EmployerDashboardData = {
  jobs: Job[];
  applications: ApplicationWithJob[];
  consentRequests: ConsentRequest[];
  topMatches: MatchedCandidate[];
};

export type AdminDashboardData = {
  users: User[];
  institutions: Institution[];
  verificationLogs: VerificationLog[];
  credentials: Credential[];
};

export async function fetchCandidateDashboard(token: string): Promise<CandidateDashboardData> {
  const [credentials, resumes, matchedJobs, applications, consentRequests] = await Promise.all([
    apiRequest<{ credentials: Credential[] }>("/credentials/me", { token }),
    apiRequest<{ resumes: Resume[] }>("/resumes/me", { token }),
    apiRequest<{ jobs: MatchedJob[] }>("/matching/me/jobs", { token }),
    apiRequest<{ applications: ApplicationWithJob[] }>("/applications/me", { token }),
    apiRequest<{ consentRequests: ConsentRequest[] }>("/consent-requests/me", { token })
  ]);

  return {
    credentials: credentials.credentials,
    resumes: resumes.resumes,
    matchedJobs: matchedJobs.jobs,
    applications: applications.applications,
    consentRequests: consentRequests.consentRequests
  };
}

export async function fetchInstitutionDashboard(token: string): Promise<InstitutionDashboardData> {
  const issuedCredentials = await apiRequest<{ credentials: Credential[] }>("/credentials/issued", { token });

  return {
    issuedCredentials: issuedCredentials.credentials
  };
}

export async function fetchEmployerDashboard(token: string, employerId: string): Promise<EmployerDashboardData> {
  const jobs = await apiRequest<{ jobs: Job[] }>("/jobs", { token });
  const employerJobs = jobs.jobs.filter((job) => job.employerId === employerId);
  const [applications, consentRequests, topMatches] = await Promise.all([
    apiRequest<{ applications: ApplicationWithJob[] }>("/applications/me", { token }),
    apiRequest<{ consentRequests: ConsentRequest[] }>("/consent-requests/me", { token }),
    employerJobs[0]
      ? apiRequest<{ candidates: MatchedCandidate[] }>(`/matching/jobs/${employerJobs[0].id}/candidates`, { token })
      : Promise.resolve({ candidates: [] })
  ]);

  return {
    jobs: employerJobs,
    applications: applications.applications,
    consentRequests: consentRequests.consentRequests,
    topMatches: topMatches.candidates
  };
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardData> {
  const [users, institutions, verificationLogs, credentials] = await Promise.all([
    apiRequest<{ users: User[] }>("/admin/users", { token }),
    apiRequest<{ institutions: Institution[] }>("/admin/institutions", { token }),
    apiRequest<{ verificationLogs: VerificationLog[] }>("/admin/verification-logs", { token }),
    apiRequest<{ credentials: Credential[] }>("/credentials/issued", { token })
  ]);

  return {
    users: users.users,
    institutions: institutions.institutions,
    verificationLogs: verificationLogs.verificationLogs,
    credentials: credentials.credentials
  };
}
