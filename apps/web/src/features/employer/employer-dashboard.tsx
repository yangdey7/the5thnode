"use client";

import {
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  LockKeyhole,
  Plus,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { getNavItem } from "@/constants/navigation";
import {
  DashboardSection,
  InsightCard,
  ProgressBar,
} from "@/features/dashboard/components/dashboard-section";
import { DashboardSettingsPage } from "@/features/dashboard/components/settings-page";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { getErrorMessage } from "@/services/api-client";
import {
  createConsentRequest,
  createJob,
  fetchJobMatches,
  fetchJobs,
  fetchMyConsentRequests,
  type CreateJobInput,
} from "@/services/phase2-service";
import { useToastStore } from "@/store/toast-store";
import type { ConsentRequest, Job, MatchedCandidate } from "@/types";

function getCandidateDisplayName(candidate: MatchedCandidate) {
  return (
    candidate.profile?.name ??
    candidate.displayName ??
    candidate.displayCode ??
    candidate.anonymousDisplayCode
  );
}

function buildConsentMessage(candidate: MatchedCandidate, job: Job | null) {
  const jobTitle = job?.title ?? "the selected role";

  return `Requesting profile access for ${getCandidateDisplayName(candidate)} after strong AI match and verified credential fit for ${jobTitle}.`;
}

function getAcademicCredentialTitles(candidate: MatchedCandidate) {
  return uniqueStrings(candidate.credentialTitles).filter((title) =>
    /academic|certificate|degree|bachelor|college/i.test(title),
  );
}

function buildAcademicVerificationMessage(
  candidate: MatchedCandidate,
  job: Job | null,
) {
  const candidateName = getCandidateDisplayName(candidate);
  const ndiContext = candidate.profile?.ndiId
    ? `NDI ID ${candidate.profile.ndiId}`
    : "the candidate's NDI ID after consent";
  const emailContext = candidate.profile?.email
    ? `email ${candidate.profile.email}`
    : "the consent-approved email channel";

  return `Requesting Academic Certificate verification for ${candidateName} using ${ndiContext} via ${emailContext} for ${job?.title ?? "the selected role"}.`;
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values));
}

export function EmployerDashboard() {
  const activeSlug = useDashboardSection();
  const searchParams = useSearchParams();
  const navItem = getNavItem("employer", activeSlug);
  const queryClient = useQueryClient();
  const [selectedCandidate, setSelectedCandidate] = useState<MatchedCandidate | null>(
    null,
  );
  const [accessReason, setAccessReason] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [jobDraft, setJobDraft] = useState<CreateJobInput>({
    title: "",
    description: "",
    location: "",
    employmentType: "full_time",
    requiredSkills: [],
    preferredSkills: [],
    minimumGpa: null,
  });
  const [dashboardJobAttempted, setDashboardJobAttempted] = useState(false);
  const addToast = useToastStore((state) => state.addToast);
  const jobsQuery = useQuery({
    queryKey: ["employer", "jobs"],
    queryFn: fetchJobs,
  });
  const jobs = jobsQuery.data ?? [];
  const selectedJobId = searchParams.get("jobId") ?? jobs[0]?.id ?? null;
  const selectedJob = jobs.find((job) => job.id === selectedJobId) ?? jobs[0] ?? null;
  const matchesQuery = useQuery({
    queryKey: ["employer", "matches", selectedJob?.id],
    queryFn: () => fetchJobMatches(selectedJob!.id),
    enabled: Boolean(selectedJob?.id),
  });
  const consentRequestsQuery = useQuery({
    queryKey: ["employer", "consent-requests"],
    queryFn: fetchMyConsentRequests,
  });
  const matches = matchesQuery.data ?? [];
  const consentRequests = consentRequestsQuery.data ?? [];
  const pendingConsentRequests = consentRequests.filter(
    (request) => request.status === "pending",
  );
  const modalIsRevealed = Boolean(selectedCandidate?.hasApprovedConsent);
  const modalCandidateName = selectedCandidate
    ? getCandidateDisplayName(selectedCandidate)
    : "Candidate";
  const dashboardJobError = getJobFormError(jobDraft);
  const dashboardJobMutation = useMutation({
    mutationFn: createJob,
    onSuccess: async (job) => {
      await queryClient.invalidateQueries({ queryKey: ["employer", "jobs"] });
      setDashboardJobAttempted(false);
      setSkills([]);
      setSkillInput("");
      setJobDraft({
        title: "",
        description: "",
        location: "",
        employmentType: "full_time",
        requiredSkills: [],
        preferredSkills: [],
        minimumGpa: null,
      });
      addToast({
        tone: "success",
        title: "Job Posted",
        description: `${job.title} is live and ready for AI matching.`,
      });
    },
    onError: (error) => {
      addToast({
        tone: "error",
        title: "Job Posting Failed",
        description: getErrorMessage(error),
      });
    },
  });
  const consentRequestMutation = useMutation({
    mutationFn: createConsentRequest,
    onSuccess: async (request) => {
      await queryClient.invalidateQueries({
        queryKey: ["employer", "consent-requests"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["employer", "matches", request.jobId],
      });
      addToast({
        tone: "success",
        title:
          request.requestType === "academic_certificate_verification"
            ? "Verification Request Sent"
            : "Access Request Sent",
        description:
          request.requestType === "academic_certificate_verification"
            ? "The candidate will receive the Academic Certificate verification request."
            : "The candidate will receive a consent request notification.",
      });
      setSelectedCandidate(null);
    },
    onError: (error) => {
      addToast({
        tone: "error",
        title: "Access Request Failed",
        description: getErrorMessage(error),
      });
    },
  });

  function openAccessRequest(candidate: MatchedCandidate) {
    setSelectedCandidate(candidate);
    setAccessReason(buildConsentMessage(candidate, selectedJob));
  }

  function sendAccessRequest(candidate: MatchedCandidate, message: string) {
    if (!selectedJob) {
      addToast({
        tone: "error",
        title: "Select a Job",
        description: "Create or select a job before requesting profile access.",
      });
      return;
    }

    consentRequestMutation.mutate({
      candidateId: candidate.candidateId,
      jobId: selectedJob.id,
      message,
    });
  }

  function sendAcademicVerificationRequest(candidate: MatchedCandidate) {
    if (!selectedJob) {
      addToast({
        tone: "error",
        title: "Select a Job",
        description: "Create or select a job before requesting verification.",
      });
      return;
    }

    consentRequestMutation.mutate({
      candidateId: candidate.candidateId,
      jobId: selectedJob.id,
      requestType: "academic_certificate_verification",
      message: buildAcademicVerificationMessage(candidate, selectedJob),
    });
  }

  if (activeSlug === "settings") {
    return <DashboardSettingsPage />;
  }

  function addSkillToDraft() {
    const skill = skillInput.trim();

    if (!skill) {
      return;
    }

    setSkills((current) =>
      [...current, skill].filter(
        (item, index, list) => list.indexOf(item) === index,
      ),
    );
    setSkillInput("");
  }

  if (activeSlug === "job-posts") {
    return (
      <EmployerJobsSection
        jobs={jobs}
        loading={jobsQuery.isLoading}
        error={jobsQuery.error ? getErrorMessage(jobsQuery.error) : null}
        onCreated={() =>
          queryClient.invalidateQueries({ queryKey: ["employer", "jobs"] })
        }
      />
    );
  }

  if (activeSlug === "candidates") {
    return (
      <EmployerMatchesSection
        jobs={jobs}
        selectedJobId={selectedJobId}
        onRequestAccess={(candidate, job) => {
          setSelectedCandidate(candidate);
          setAccessReason(buildConsentMessage(candidate, job));
        }}
        requestingCandidateId={
          consentRequestMutation.isPending
            ? consentRequestMutation.variables?.candidateId
            : null
        }
      />
    );
  }

  if (activeSlug === "requests") {
    return (
      <EmployerConsentRequestsSection
        requests={consentRequests}
        loading={consentRequestsQuery.isLoading}
        error={
          consentRequestsQuery.error
            ? getErrorMessage(consentRequestsQuery.error)
            : null
        }
      />
    );
  }

  if (activeSlug === "verification") {
    return (
      <EmployerAcademicVerificationSection
        job={selectedJob}
        matches={matches}
        loading={matchesQuery.isLoading}
        error={matchesQuery.error ? getErrorMessage(matchesQuery.error) : null}
        requestingCandidateId={
          consentRequestMutation.isPending
            ? consentRequestMutation.variables?.candidateId
            : null
        }
        onRequestVerification={sendAcademicVerificationRequest}
      />
    );
  }

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge variant="outline" className="bg-white text-primary">
          {navItem.label}
        </Badge>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
          AI Recruitment Workspace
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Secure hiring tools with candidate discovery, credential
          verification, and candidate-controlled profile access.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <InsightCard
          label="Recommended candidates"
          value={String(matches.length)}
          detail="Ranked by AI match fit"
          icon={Users}
        />
        <InsightCard
          label="Open job posts"
          value={String(jobs.length)}
          detail="Hiring workflows in progress"
          icon={BriefcaseBusiness}
        />
        <InsightCard
          label="Access requests"
          value={String(pendingConsentRequests.length)}
          detail="Consent-controlled profile views"
          icon={LockKeyhole}
          tone="gold"
        />
      </section>

      <DashboardSection
        eyebrow="AI recommendations"
        title="Recommended Candidates"
        description="Candidate names are shown for recruitment review, while NDI ID, email, phone, and resume details remain consent-protected."
      >
        {!selectedJob ? (
          <EmptyState
            icon={BriefcaseBusiness}
            title="No job selected"
            description="Create a job to generate candidate matches."
          />
        ) : matchesQuery.isLoading ? (
          <p className="text-sm text-slate-500">Loading candidate matches...</p>
        ) : matchesQuery.error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {getErrorMessage(matchesQuery.error)}
          </p>
        ) : matches.length > 0 ? (
          <div className="grid gap-4 xl:grid-cols-3">
            {matches.slice(0, 6).map((candidate) => (
              <AnonymizedCandidateCard
                key={candidate.candidateId}
                candidate={candidate}
                job={selectedJob}
                requesting={
                  consentRequestMutation.isPending &&
                  consentRequestMutation.variables?.candidateId ===
                    candidate.candidateId
                }
                onRequestAccess={openAccessRequest}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No matches yet"
            description="Upload candidate resumes and issue credentials to generate matches."
          />
        )}
      </DashboardSection>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <DashboardSection
          eyebrow="Job posts"
          title="Create Job"
          description="Create a role and use verified skills and credentials for matching."
        >
          <Card>
            <CardContent className="grid gap-4 p-6">
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Job title
                </label>
                <Input
                  className="mt-2"
                  value={jobDraft.title}
                  placeholder="Role title"
                  onChange={(event) =>
                    setJobDraft((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Description
                </label>
                <Textarea
                  className="mt-2"
                  value={jobDraft.description}
                  placeholder="Describe the role, responsibilities, and requirements."
                  onChange={(event) =>
                    setJobDraft((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Location
                  </label>
                  <Input
                    className="mt-2"
                    value={jobDraft.location}
                    placeholder="Work location"
                    onChange={(event) =>
                      setJobDraft((current) => ({
                        ...current,
                        location: event.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Employment type
                  </label>
                  <select
                    className="mt-2 flex h-11 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    value={jobDraft.employmentType}
                    onChange={(event) =>
                      setJobDraft((current) => ({
                        ...current,
                        employmentType: event.target.value,
                      }))
                    }
                  >
                    <option value="full_time">Full-time</option>
                    <option value="part_time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Required skills
                </label>
                <div className="mt-2 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
                  {skills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                  <div className="flex min-w-48 flex-1 gap-2">
                    <Input
                      className="h-8"
                      value={skillInput}
                      placeholder="Add required skill"
                      onChange={(event) => setSkillInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addSkillToDraft();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addSkillToDraft}
                    >
                      <Plus className="mr-1 h-3 w-3" aria-hidden="true" />
                      Add
                    </Button>
                  </div>
                </div>
              </div>
              <Button
                disabled={dashboardJobMutation.isPending}
                onClick={() => {
                  setDashboardJobAttempted(true);

                  if (dashboardJobError) {
                    return;
                  }

                  dashboardJobMutation.mutate({
                    ...jobDraft,
                    title: jobDraft.title.trim(),
                    description: jobDraft.description.trim(),
                    location: jobDraft.location.trim(),
                    requiredSkills: skills,
                  });
                }}
              >
                <BriefcaseBusiness
                  className="mr-2 h-4 w-4"
                  aria-hidden="true"
                />
                {dashboardJobMutation.isPending ? "Posting Job..." : "Post Job"}
              </Button>
              {dashboardJobAttempted && dashboardJobError ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {dashboardJobError}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </DashboardSection>

        <DashboardSection
          eyebrow="Verification"
          title="Credential Verification"
          description="Trust scoring table for candidate credential checks."
        >
          <Card>
            <CardHeader>
              <CardTitle>Verification Queue</CardTitle>
              <CardDescription>
                Verification status from matched candidate credentials.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {matches.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Candidate</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Credentials</TableHead>
                      <TableHead>Trust score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matches.slice(0, 5).map((candidate) => (
                      <TableRow key={candidate.candidateId}>
                        <TableCell>
                          <p className="font-medium text-slate-900">
                            {getCandidateDisplayName(candidate)}
                          </p>
                          <p className="text-[13px] text-slate-500">
                            {candidate.hasApprovedConsent
                              ? "Profile shared"
                              : "NDI and contact protected"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={candidate.verificationStatus} />
                        </TableCell>
                        <TableCell>
                          {candidate.credentialTitles.length}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-slate-950">
                              {candidate.matchScore}
                            </span>
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${candidate.matchScore}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState
                  icon={ShieldCheck}
                  title="No verification data"
                  description="Matched candidates with credentials will appear here."
                />
              )}
            </CardContent>
          </Card>
        </DashboardSection>
      </section>

      <Modal
        open={Boolean(selectedCandidate)}
        title={
          modalIsRevealed
            ? "Approved Candidate Profile"
            : "Secure Access Request"
        }
        onClose={() => setSelectedCandidate(null)}
      >
        <div className="grid gap-5">
          <div className="rounded-2xl border border-primary/20 bg-slate-50 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 text-primary"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-slate-950">
                  {modalIsRevealed
                    ? "Consent approved"
                    : "Candidate-controlled sharing"}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {modalIsRevealed
                    ? "This candidate has already approved profile access for the hiring workflow."
                    : "This request asks the candidate to approve profile visibility. NDI and contact details remain hidden until consent is granted."}
                </p>
              </div>
            </div>
          </div>
          {modalIsRevealed ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-950">
                {modalCandidateName}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {selectedCandidate?.profile?.email ?? "Email unavailable"} -{" "}
                {selectedCandidate?.profile?.phone ?? "phone unavailable"}
              </p>
              {selectedCandidate?.profile?.resumeSummary ? (
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {selectedCandidate.profile.resumeSummary}
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Reason for request
                </label>
                <Textarea
                  className="mt-2"
                  value={accessReason}
                  onChange={(event) => setAccessReason(event.target.value)}
                />
              </div>
              <Button
                disabled={!selectedCandidate || consentRequestMutation.isPending}
                onClick={() => {
                  if (selectedCandidate) {
                    sendAccessRequest(selectedCandidate, accessReason);
                  }
                }}
              >
                <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                {consentRequestMutation.isPending
                  ? "Sending Request..."
                  : "Send Access Request"}
              </Button>
            </>
          )}
          <div className="flex items-center gap-2 text-[13px] text-slate-500">
            <CheckCircle2
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
            {modalIsRevealed
              ? "Profile access is audit logged."
              : "Request will be logged for audit and candidate review."}
          </div>
        </div>
      </Modal>
    </div>
  );
}

function EmployerConsentRequestsSection({
  requests,
  loading,
  error,
}: {
  requests: ConsentRequest[];
  loading: boolean;
  error: string | null;
}) {
  return (
    <DashboardSection
      eyebrow="Consent"
      title="Profile Access Requests"
      description="Backend consent requests sent to candidates for profile visibility."
    >
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading access requests...</p>
      ) : requests.length > 0 ? (
        <div className="grid gap-3">
          {requests.map((request) => (
            <Card key={request.id}>
              <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="font-semibold text-slate-950">
                    {request.candidateName ?? "Candidate"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {request.jobTitle ?? "Selected job"} -{" "}
                    {request.message ?? "Profile access requested"}
                  </p>
                  <p className="mt-1 text-[13px] text-slate-500">
                    Requested {new Date(request.requestedAt).toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={LockKeyhole}
          title="No access requests"
          description="Candidate profile access requests will appear here after they are sent."
        />
      )}
    </DashboardSection>
  );
}

function EmployerAcademicVerificationSection({
  job,
  matches,
  loading,
  error,
  requestingCandidateId,
  onRequestVerification,
}: {
  job: Job | null;
  matches: MatchedCandidate[];
  loading: boolean;
  error: string | null;
  requestingCandidateId: string | null | undefined;
  onRequestVerification: (candidate: MatchedCandidate) => void;
}) {
  const verificationCandidates = matches
    .slice(0, 10)
    .map((candidate) => ({
      candidate,
      academicTitles: getAcademicCredentialTitles(candidate),
    }))
    .filter((entry) => entry.academicTitles.length > 0);

  return (
    <DashboardSection
      eyebrow="Academic verification"
      title="Academic Certificate Verification"
      description="Request certificate verification from the top recommended candidates using the candidate NDI identity and approved email channel."
    >
      {!job ? (
        <EmptyState
          icon={BriefcaseBusiness}
          title="No job selected"
          description="Create or select a job before requesting Academic Certificate verification."
        />
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading verification candidates...</p>
      ) : verificationCandidates.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{job.title}</CardTitle>
            <CardDescription>
              Candidates are extracted from the AI recommendation list for this job.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Academic certificate</TableHead>
                  <TableHead>NDI and email route</TableHead>
                  <TableHead>Trust score</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {verificationCandidates.map(({ candidate, academicTitles }) => {
                  const isRequesting =
                    requestingCandidateId === candidate.candidateId;

                  return (
                    <TableRow key={candidate.candidateId}>
                      <TableCell>
                        <p className="font-medium text-slate-900">
                          {getCandidateDisplayName(candidate)}
                        </p>
                        <p className="text-[13px] text-slate-500">
                          {candidate.hasApprovedConsent
                            ? "Profile shared"
                            : "NDI and contact protected"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="grid gap-1">
                          {academicTitles.map((title) => (
                            <span key={title} className="text-sm text-slate-700">
                              {title}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-slate-700">
                          {candidate.profile?.ndiId ?? "NDI hidden until consent"}
                        </p>
                        <p className="text-[13px] text-slate-500">
                          {candidate.profile?.email ??
                            "Email request routed through consent"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="grid gap-2">
                          <StatusBadge status={candidate.verificationStatus} />
                          <ProgressBar
                            label={`${candidate.matchScore}% match`}
                            value={candidate.matchScore}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          disabled={isRequesting}
                          onClick={() => onRequestVerification(candidate)}
                        >
                          <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                          {isRequesting
                            ? "Requesting..."
                            : "Request Verification"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={ShieldCheck}
          title="No academic certificates found"
          description="Top recommended candidates with Academic Certificate credentials will appear here."
        />
      )}
    </DashboardSection>
  );
}

function splitSkills(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getJobFormError(input: {
  title: string;
  description: string;
  minimumGpa?: string | null;
}) {
  if (input.title.trim().length < 2) {
    return "Enter a job title with at least 2 characters.";
  }

  if (input.description.trim().length < 10) {
    return "Enter a job description with at least 10 characters.";
  }

  const minimumGpa = input.minimumGpa?.trim();

  if (minimumGpa) {
    const parsedMinimum = Number(minimumGpa);

    if (
      !Number.isFinite(parsedMinimum) ||
      parsedMinimum < 0 ||
      parsedMinimum > 100
    ) {
      return "Minimum percentage must be a number from 0 to 100.";
    }
  }

  return null;
}

function EmployerJobsSection({
  jobs,
  loading,
  error,
  onCreated,
}: {
  jobs: Job[];
  loading: boolean;
  error: string | null;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    employmentType: "full_time",
    requiredSkills: "",
    preferredSkills: "",
    minimumGpa: "",
  });
  const [formAttempted, setFormAttempted] = useState(false);
  const formError = getJobFormError(form);
  const jobMutation = useMutation({
    mutationFn: (input: CreateJobInput) => createJob(input),
    onSuccess: () => {
      setFormAttempted(false);
      setForm({
        title: "",
        description: "",
        location: "",
        employmentType: "full_time",
        requiredSkills: "",
        preferredSkills: "",
        minimumGpa: "",
      });
      onCreated();
    },
  });

  function updateForm(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="grid gap-6">
      <DashboardSection
        eyebrow="Job posting"
        title="Create Job"
        description="Create a role and use it immediately for AI matching."
      >
        <Card>
          <CardContent>
            <form
              className="grid gap-4 p-6"
              onSubmit={(event) => {
                event.preventDefault();

                setFormAttempted(true);

                if (formError) {
                  return;
                }

                jobMutation.mutate({
                  title: form.title.trim(),
                  description: form.description.trim(),
                  location: form.location.trim(),
                  employmentType: form.employmentType.trim(),
                  requiredSkills: splitSkills(form.requiredSkills),
                  preferredSkills: splitSkills(form.preferredSkills),
                  minimumGpa: form.minimumGpa.trim() || null,
                });
              }}
            >
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Job title
                </label>
                <Input
                  className="mt-2"
                  value={form.title}
                  placeholder="Role title"
                  onChange={(event) => updateForm("title", event.target.value)}
                />
              </div>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Description
                </label>
                <Textarea
                  className="mt-2"
                  value={form.description}
                  placeholder="Describe the role, responsibilities, and requirements."
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Location
                  </label>
                  <Input
                    className="mt-2"
                    value={form.location}
                    placeholder="Work location"
                    onChange={(event) => updateForm("location", event.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Employment type
                  </label>
                  <Input
                    className="mt-2"
                    value={form.employmentType}
                    onChange={(event) =>
                      updateForm("employmentType", event.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Minimum percentage
                  </label>
                  <Input
                    className="mt-2"
                    value={form.minimumGpa}
                    placeholder="0-100"
                    onChange={(event) =>
                      updateForm("minimumGpa", event.target.value)
                    }
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Required skills
                  </label>
                  <Input
                    className="mt-2"
                    value={form.requiredSkills}
                    placeholder="Comma-separated skills"
                    onChange={(event) =>
                      updateForm("requiredSkills", event.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Preferred skills
                  </label>
                  <Input
                    className="mt-2"
                    value={form.preferredSkills}
                    placeholder="Comma-separated skills"
                    onChange={(event) =>
                      updateForm("preferredSkills", event.target.value)
                    }
                  />
                </div>
              </div>
              {formAttempted && formError ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </p>
              ) : null}
              {jobMutation.error ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {getErrorMessage(jobMutation.error)}
                </p>
              ) : null}
              <Button type="submit" disabled={jobMutation.isPending}>
                <BriefcaseBusiness className="mr-2 h-4 w-4" aria-hidden="true" />
                {jobMutation.isPending ? "Creating..." : "Create Job"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </DashboardSection>

      <DashboardSection eyebrow="Open roles" title="Employer Jobs">
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : loading ? (
          <p className="text-sm text-slate-500">Loading jobs...</p>
        ) : jobs.length > 0 ? (
          <div className="grid gap-3">
            {jobs.map((job) => (
              <Card key={job.id}>
                <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">{job.title}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {job.location ?? "Thimphu"} - {job.requiredSkills.join(", ")}
                    </p>
                  </div>
                  <Link href={`/employer?section=candidates&jobId=${job.id}`}>
                    <Button type="button" variant="outline">
                      <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
                      View Matches
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={BriefcaseBusiness}
            title="No jobs yet"
            description="Create a job to start matching candidates."
          />
        )}
      </DashboardSection>
    </div>
  );
}

function EmployerMatchesSection({
  jobs,
  selectedJobId,
  onRequestAccess,
  requestingCandidateId,
}: {
  jobs: Job[];
  selectedJobId: string | null;
  onRequestAccess: (candidate: MatchedCandidate, job: Job) => void;
  requestingCandidateId: string | null | undefined;
}) {
  const selectedJob = jobs.find((job) => job.id === selectedJobId) ?? jobs[0];
  const matchesQuery = useQuery({
    queryKey: ["employer", "matches", selectedJob?.id],
    queryFn: () => fetchJobMatches(selectedJob!.id),
    enabled: Boolean(selectedJob?.id),
  });
  const matches = matchesQuery.data ?? [];

  return (
    <DashboardSection
      eyebrow="AI matching"
      title="Candidate Matches"
      description="Candidate names are displayed, while NDI ID, contact details, resume details, and full profile data remain consent-protected."
    >
      {!selectedJob ? (
        <EmptyState
          icon={Users}
          title="No job selected"
          description="Create a job first, then view AI-ranked candidates."
        />
      ) : (
        <div className="grid gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">{selectedJob.title}</p>
            <p className="mt-1 text-sm text-slate-500">
              Required: {selectedJob.requiredSkills.join(", ")}
            </p>
          </div>
          {matchesQuery.isLoading ? (
            <p className="text-sm text-slate-500">Loading matches...</p>
          ) : matchesQuery.error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {getErrorMessage(matchesQuery.error)}
            </p>
          ) : matches.length > 0 ? (
            <div className="grid gap-4 xl:grid-cols-3">
              {matches.map((candidate) => (
                <AnonymizedCandidateCard
                  key={candidate.candidateId}
                  candidate={candidate}
                  job={selectedJob}
                  requesting={requestingCandidateId === candidate.candidateId}
                  onRequestAccess={(matchedCandidate) =>
                    onRequestAccess(matchedCandidate, selectedJob)
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title="No matches yet"
              description="Upload candidate resumes and issue credentials to generate matches."
            />
          )}
        </div>
      )}
    </DashboardSection>
  );
}

function AnonymizedCandidateCard({
  candidate,
  job,
  requesting,
  onRequestAccess,
}: {
  candidate: MatchedCandidate;
  job: Job | null;
  requesting?: boolean;
  onRequestAccess?: (candidate: MatchedCandidate) => void;
}) {
  const hasConsent = candidate.hasConsent || candidate.hasApprovedConsent;
  const requestSent = candidate.consentStatus === "pending";
  const credentialTitles = uniqueStrings(candidate.credentialTitles);

  return (
    <Card>
      <CardContent className="grid gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-lg font-semibold text-slate-950">
              {getCandidateDisplayName(candidate)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {credentialTitles.length} verified credential
              {credentialTitles.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-100 px-3 py-2 text-center">
            <p className="text-xl font-bold text-primary">
              {candidate.matchScore}%
            </p>
            <p className="text-[11px] font-medium text-slate-500">match</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            {hasConsent ? (
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            ) : (
              <LockKeyhole className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
            {hasConsent ? "Consent approved" : "NDI and contact protected"}
          </div>
          <p className="mt-2 text-sm text-slate-500">
            {hasConsent
              ? `${candidate.profile?.email ?? "Email unavailable"} - ${
                  candidate.profile?.phone ?? "phone unavailable"
                }`
              : "NDI ID, email, phone, and resume path are hidden until consent is approved."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {candidate.skills.map((skill) => (
            <Badge key={skill} variant="outline">
              {skill}
            </Badge>
          ))}
        </div>
        <div className="grid gap-2">
          {credentialTitles.map((title) => (
            <div key={title} className="text-sm text-slate-600">
              {title}
            </div>
          ))}
        </div>
        <StatusBadge
          status={
            hasConsent
              ? "approved"
              : candidate.consentStatus === "rejected"
                ? "rejected"
                : "pending"
          }
          label={
            hasConsent
              ? "Consent approved"
              : requestSent
                ? "Awaiting consent"
                : candidate.consentStatus === "rejected"
                  ? "Consent rejected"
                  : "No consent"
          }
        />
        {onRequestAccess ? (
          <Button
            variant={hasConsent || requestSent ? "outline" : "default"}
            disabled={!job || requestSent || requesting}
            onClick={() => onRequestAccess(candidate)}
          >
            <ShieldCheck className="mr-2 h-4 w-4" aria-hidden="true" />
            {hasConsent
              ? "Profile Shared"
              : requestSent
                ? "Awaiting Consent"
                : requesting
                  ? "Sending Request..."
                  : "Request Access"}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
