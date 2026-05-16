"use client";

import {
  BadgeCheck,
  BrainCircuit,
  BriefcaseBusiness,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  FileUp,
  GraduationCap,
  LockKeyhole,
  QrCode,
  Send,
  ShieldCheck,
  Stamp,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  DashboardSection,
  ProgressBar,
  ProgressRing,
} from "@/features/dashboard/components/dashboard-section";
import { DashboardSettingsPage } from "@/features/dashboard/components/settings-page";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/shared/empty-state";
import { getNavItem } from "@/constants/navigation";
import { useAuthStore } from "@/features/auth/store";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { getErrorMessage } from "@/services/api-client";
import { useToastStore } from "@/store/toast-store";
import {
  convertGradeToPercentagePreview,
  formatGradeCountry,
  formatGradeScale,
  gradeCountryOptions,
  gradeScaleOptionsByCountry,
} from "@/utils/grade-conversion";
import {
  applyToJob,
  approveConsentRequest,
  createDegreeRequest,
  fetchCandidateJobMatches,
  fetchMyConsentRequests,
  fetchMyDegreeRequests,
  fetchMyApplications,
  fetchMyCredentials,
  fetchDegreeRequestNdiClaimSession,
  fetchMyResumes,
  rejectConsentRequest,
  startDegreeRequestNdiClaim,
  uploadResume,
  type CreateDegreeRequestInput,
} from "@/services/phase2-service";
import type {
  ApplicationWithJob,
  ConsentRequest,
  Credential,
  DegreeRequest,
  MatchedJob,
  NdiCredentialClaimSession,
  Resume,
} from "@/types";

type LocalResume = {
  fileName: string;
  fileSize: string;
  parsedAt: string;
};

const acceptedResumeTypes = [".pdf"];
const maxResumeSize = 5 * 1024 * 1024;

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function formatConsentTime(value: string | null) {
  if (!value) {
    return "Time unavailable";
  }

  return new Date(value).toLocaleString();
}

function getConsentEmployerName(request: ConsentRequest) {
  return request.employerName ?? request.jobCompany ?? "Employer";
}

function getConsentRequestedFields(request: ConsentRequest) {
  if (request.requestType === "academic_certificate_verification") {
    return "Academic Certificate verification through NDI identity and the approved email channel.";
  }

  const jobContext = request.jobTitle ? ` for ${request.jobTitle}` : "";

  return `Profile, resume summary, contact details, and credential portfolio${jobContext}.`;
}

function getConsentReason(request: ConsentRequest) {
  if (request.requestType === "academic_certificate_verification") {
    return (
      request.message ??
      "The employer requested Academic Certificate verification for a shortlisted role."
    );
  }

  return (
    request.message ??
    "The employer requested access after reviewing anonymized matching signals."
  );
}

export function CandidateDashboard() {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("candidate", activeSlug);
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const addToast = useToastStore((state) => state.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [selectedResume, setSelectedResume] = useState<File | null>(null);
  const [uploadedResume, setUploadedResume] = useState<LocalResume | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isParsingResume, setIsParsingResume] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [ndiClaimSession, setNdiClaimSession] =
    useState<NdiCredentialClaimSession | null>(null);
  const [ndiClaimError, setNdiClaimError] = useState<string | null>(null);
  const queriesEnabled = Boolean(token);
  const resumesQuery = useQuery({
    queryKey: ["candidate", "resumes"],
    queryFn: fetchMyResumes,
    enabled: queriesEnabled,
  });
  const credentialsQuery = useQuery({
    queryKey: ["candidate", "credentials"],
    queryFn: fetchMyCredentials,
    enabled: queriesEnabled,
  });
  const matchedJobsQuery = useQuery({
    queryKey: ["candidate", "matched-jobs"],
    queryFn: fetchCandidateJobMatches,
    enabled: queriesEnabled,
  });
  const applicationsQuery = useQuery({
    queryKey: ["candidate", "applications"],
    queryFn: fetchMyApplications,
    enabled: queriesEnabled,
  });
  const degreeRequestsQuery = useQuery({
    queryKey: ["candidate", "degree-requests"],
    queryFn: fetchMyDegreeRequests,
    enabled: queriesEnabled,
  });
  const consentRequestsQuery = useQuery({
    queryKey: ["candidate", "consent-requests"],
    queryFn: fetchMyConsentRequests,
    enabled: queriesEnabled,
  });
  const resumeUpload = useMutation({
    mutationFn: uploadResume,
    onSuccess: async () => {
      setUploadError(null);
      await queryClient.invalidateQueries({ queryKey: ["candidate", "resumes"] });
      await queryClient.invalidateQueries({ queryKey: ["candidate", "matched-jobs"] });
    },
    onError: (error) => setUploadError(getErrorMessage(error)),
  });
  const applyMutation = useMutation({
    mutationFn: applyToJob,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["candidate", "applications"] });
      await queryClient.invalidateQueries({ queryKey: ["candidate", "matched-jobs"] });
    },
  });
  const createDegreeRequestMutation = useMutation({
    mutationFn: createDegreeRequest,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["candidate", "degree-requests"],
      });
    },
  });
  const startNdiClaimMutation = useMutation({
    mutationFn: startDegreeRequestNdiClaim,
    onSuccess: (session) => {
      setNdiClaimError(null);
      setNdiClaimSession(session);
    },
    onError: (error) => setNdiClaimError(getErrorMessage(error)),
  });
  const approveConsentMutation = useMutation({
    mutationFn: approveConsentRequest,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["candidate", "consent-requests"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["candidate", "matched-jobs"],
      });
    },
  });
  const rejectConsentMutation = useMutation({
    mutationFn: rejectConsentRequest,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["candidate", "consent-requests"],
      });
    },
  });
  const resumes = resumesQuery.data ?? [];
  const credentials = credentialsQuery.data ?? [];
  const matchedJobs = matchedJobsQuery.data ?? [];
  const applications = applicationsQuery.data ?? [];
  const degreeRequests = degreeRequestsQuery.data ?? [];
  const consentRequests = consentRequestsQuery.data ?? [];
  const pendingRequests = consentRequests.filter(
    (request) => request.status === "pending",
  );
  const completedRequests = consentRequests.filter(
    (request) => request.status !== "pending",
  );
  const appliedJobIds = new Set(
    applications.map((row) => row.application.jobId),
  );
  const latestResume = resumes[0];
  const readyDegreeRequests = degreeRequests.filter(
    (request) => request.status === "approved",
  );
  const resumeStatusLabel = uploadedResume
    ? `${uploadedResume.fileName} uploaded for matching`
    : latestResume
      ? `Parsed ${new Date(latestResume.createdAt).toLocaleDateString()}`
      : "No resume uploaded";
  const profileCompletion = Math.min(
    100,
    40 +
      (latestResume ? 25 : 0) +
      (credentials.length > 0 ? 25 : 0) +
      (applications.length > 0 ? 10 : 0),
  );
  const credentialStrength = Math.min(100, credentials.length * 30);
  const resumeClarity = latestResume ? 94 : 0;
  const consentReadiness =
    consentRequests.length > 0
      ? Math.round(
          (completedRequests.length / consentRequests.length) * 100,
        )
      : 0;

  function handleResumeFile(file: File | null) {
    if (!file) {
      return;
    }

    resumeUpload.mutate(file);
  }

  function selectResume(file: File | undefined) {
    if (!file) {
      return;
    }

    const fileName = file.name.toLowerCase();
    const isAccepted = acceptedResumeTypes.some((type) =>
      fileName.endsWith(type),
    );

    if (!isAccepted) {
      setResumeError("Upload a PDF resume.");
      setSelectedResume(null);
      setUploadProgress(0);
      return;
    }

    if (file.size > maxResumeSize) {
      setResumeError("Resume must be 5 MB or smaller.");
      setSelectedResume(null);
      setUploadProgress(0);
      return;
    }

    setResumeError(null);
    setSelectedResume(file);
    setUploadProgress(35);
  }

  async function uploadSelectedResume() {
    if (!selectedResume) {
      setResumeError("Choose a resume file first.");
      return;
    }

    setIsParsingResume(true);
    setUploadProgress(70);

    try {
      const resume = await resumeUpload.mutateAsync(selectedResume);
      const parsedResume = {
        fileName: selectedResume.name,
        fileSize: formatFileSize(selectedResume.size),
        parsedAt: new Intl.DateTimeFormat("en", {
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(resume.createdAt)),
      };

      setUploadedResume(parsedResume);
      setUploadProgress(100);
      setSelectedResume(null);
      setResumeModalOpen(false);
      addToast({
        tone: "success",
        title: "Resume Uploaded",
        description: `${parsedResume.fileName} was uploaded and parsed for matching.`,
      });
    } catch (error) {
      const message = getErrorMessage(error);
      setResumeError(message);
      addToast({
        tone: "error",
        title: "Resume Upload Failed",
        description: message,
      });
    } finally {
      setIsParsingResume(false);
    }
  }

  function approveConsent(id: string, employerName: string) {
    approveConsentMutation.mutate(id, {
      onSuccess: () => {
        addToast({
          tone: "success",
          title: "Consent Approved",
          description: `${employerName} can now view the approved profile details.`,
        });
      },
      onError: (error) => {
        addToast({
          tone: "error",
          title: "Consent Approval Failed",
          description: getErrorMessage(error),
        });
      },
    });
  }

  function rejectConsent(id: string, employerName: string) {
    rejectConsentMutation.mutate(id, {
      onSuccess: () => {
        addToast({
          tone: "info",
          title: "Consent Rejected",
          description: `${employerName} will continue seeing anonymized candidate data only.`,
        });
      },
      onError: (error) => {
        addToast({
          tone: "error",
          title: "Consent Rejection Failed",
          description: getErrorMessage(error),
        });
      },
    });
  }

  function handleStartNdiClaim(requestId: string) {
    setNdiClaimError(null);
    startNdiClaimMutation.mutate(requestId);
  }

  function handleCloseNdiClaimModal() {
    setNdiClaimSession(null);
  }

  useEffect(() => {
    const sessionId = ndiClaimSession?.sessionId;

    if (
      !sessionId ||
      ndiClaimSession.status === "accepted" ||
      ndiClaimSession.status === "failed" ||
      ndiClaimSession.status === "expired"
    ) {
      return;
    }

    const activeSessionId = sessionId;
    let isActive = true;

    async function pollClaimSession() {
      try {
        const latestSession =
          await fetchDegreeRequestNdiClaimSession(activeSessionId);

        if (isActive) {
          setNdiClaimSession(latestSession);
        }
      } catch (error) {
        if (isActive) {
          setNdiClaimError(getErrorMessage(error));
        }
      }
    }

    const intervalId = window.setInterval(pollClaimSession, 1500);
    void pollClaimSession();

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [ndiClaimSession?.sessionId, ndiClaimSession?.status]);

  const ndiClaimModal = (
    <NdiClaimModal
      session={ndiClaimSession}
      error={ndiClaimError}
      onClose={handleCloseNdiClaimModal}
    />
  );

  if (activeSlug === "settings") {
    return <DashboardSettingsPage />;
  }

  if (activeSlug === "resume") {
    return (
      <>
        <CandidateResumeSection
          resumes={resumes}
          loading={resumesQuery.isLoading}
          uploading={resumeUpload.isPending}
          error={uploadError ?? (resumesQuery.error ? getErrorMessage(resumesQuery.error) : null)}
          onUpload={handleResumeFile}
        />
        {ndiClaimModal}
      </>
    );
  }

  if (activeSlug === "my-credentials") {
    return (
      <>
        <CandidateCredentialSection
          credentials={credentials}
          loading={credentialsQuery.isLoading}
          error={credentialsQuery.error ? getErrorMessage(credentialsQuery.error) : null}
        />
        {ndiClaimModal}
      </>
    );
  }

  if (activeSlug === "applications") {
    return (
      <>
        <CandidateApplicationsSection
          applications={applications}
          loading={applicationsQuery.isLoading}
          error={applicationsQuery.error ? getErrorMessage(applicationsQuery.error) : null}
        />
        {ndiClaimModal}
      </>
    );
  }

  if (activeSlug === "degree-requests") {
    return (
      <>
        <CandidateDegreeRequestsSection
          requests={degreeRequests}
          loading={degreeRequestsQuery.isLoading}
          error={
            degreeRequestsQuery.error
              ? getErrorMessage(degreeRequestsQuery.error)
              : null
          }
          creating={createDegreeRequestMutation.isPending}
          createError={
            createDegreeRequestMutation.error
              ? getErrorMessage(createDegreeRequestMutation.error)
              : null
          }
          onCreate={(input) => createDegreeRequestMutation.mutate(input)}
          claimingRequestId={startNdiClaimMutation.variables ?? null}
          claiming={startNdiClaimMutation.isPending}
          claimError={ndiClaimError}
          onStartNdiClaim={handleStartNdiClaim}
        />
        {ndiClaimModal}
      </>
    );
  }

  if (activeSlug === "employer-requests") {
    return (
      <>
        <CandidateEmployerRequestsSection
          pendingRequests={pendingRequests}
          completedRequests={completedRequests}
          loading={consentRequestsQuery.isLoading}
          error={
            consentRequestsQuery.error
              ? getErrorMessage(consentRequestsQuery.error)
              : null
          }
          approvingId={
            approveConsentMutation.isPending
              ? approveConsentMutation.variables
              : null
          }
          rejectingId={
            rejectConsentMutation.isPending
              ? rejectConsentMutation.variables
              : null
          }
          onApprove={approveConsent}
          onReject={rejectConsent}
        />
        {ndiClaimModal}
      </>
    );
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden">
          <CardContent className="grid gap-6 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <Badge variant="outline" className="bg-white text-primary">
                {navItem.label}
              </Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
                {user?.name ?? "Candidate Profile"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Candidate workspace for verified credentials, resume-based job
                matching, and candidate-controlled profile sharing.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Badge variant="verified" className="gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {user?.status === "active" ? "Verified identity" : "Account pending"}
                </Badge>
                <Badge variant="outline" className="gap-1.5">
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  {resumeStatusLabel}
                </Badge>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  onClick={() => setResumeModalOpen(true)}
                >
                  <FileUp className="mr-2 h-4 w-4" aria-hidden="true" />
                  Upload Resume
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    addToast({
                      tone: "info",
                      title: "Credential Portfolio",
                      description: "Verified credentials are shown below with public QR verification status.",
                    })
                  }
                >
                  <BadgeCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                  View Credentials
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    addToast({
                      tone: "info",
                      title: "Consent Center",
                      description: `${pendingRequests.length} pending request${pendingRequests.length === 1 ? "" : "s"} need your review.`,
                    })
                  }
                >
                  <LockKeyhole className="mr-2 h-4 w-4" aria-hidden="true" />
                  Manage Consent
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    window.location.href = "/candidate?section=degree-requests";
                  }}
                >
                  <GraduationCap className="mr-2 h-4 w-4" aria-hidden="true" />
                  Request Degree
                </Button>
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <ProgressRing
                value={profileCompletion}
                label="Profile completion"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trust Snapshot</CardTitle>
            <CardDescription>
              Personal readiness signals for employers.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {[
              ["Credential strength", credentialStrength],
              ["Resume clarity", resumeClarity],
              ["Consent readiness", consentReadiness],
            ].map(([label, value]) => (
              <ProgressBar
                key={label}
                label={String(label)}
                value={Number(value)}
              />
            ))}
          </CardContent>
        </Card>
      </section>

      <DashboardSection
        eyebrow="Degree request"
        title="Academic Certificate Ready"
        description="Approved degree requests are ready for the next NDI issuer integration."
      >
        {readyDegreeRequests.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {readyDegreeRequests.slice(0, 2).map((request) => (
              <Card key={request.id}>
                <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-white">
                      <Stamp className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-950">
                        {request.targetCredentialTitle}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {request.programName} approved by{" "}
                        {request.institutionName ?? "issuer"}
                      </p>
                    </div>
                  </div>
                  <Button
                    disabled={startNdiClaimMutation.isPending}
                    onClick={() => handleStartNdiClaim(request.id)}
                  >
                    {startNdiClaimMutation.isPending &&
                    startNdiClaimMutation.variables === request.id
                      ? "Starting..."
                      : "Start NDI Issuing Flow"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={GraduationCap}
            title="No approved degree request"
            description="Create a degree request and wait for institution approval to begin the Academic Certificate issuing handoff."
          />
        )}
        {ndiClaimError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {ndiClaimError}
          </p>
        ) : null}
      </DashboardSection>

      <DashboardSection
        eyebrow="Credential portfolio"
        title="Verified Credentials"
        description="Modern credential cards with QR verification status, lifecycle chips, and clear issuer context."
      >
        {credentials.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {credentials.map((credential) => (
              <Card
                key={credential.id}
                className="group transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10"
              >
                <CardContent className="grid h-full gap-5 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-lg font-semibold text-slate-950">
                        {credential.title}
                      </p>
                      <p className="mt-2 text-sm text-slate-500">
                        {credential.institutionName ?? "Verified issuer"}
                      </p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#5ED8A5]/30 bg-[#5ED8A5]/10 text-[#5ED8A5] shadow-sm">
                      <QrCode className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Issued</span>
                      <span className="font-medium text-slate-900">
                        {new Date(credential.issuedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Expires</span>
                      <span className="font-medium text-slate-900">
                        {credential.expiresAt
                          ? new Date(credential.expiresAt).toLocaleDateString()
                          : "No expiry"}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <StatusBadge status={credential.status} />
                    <Badge variant="verified" className="gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      QR verified
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={BadgeCheck}
            title="No credentials yet"
            description="Issued credentials from institutions will appear here."
          />
        )}
      </DashboardSection>

      <DashboardSection
        eyebrow="AI matching"
        title="Recommended Jobs"
        description="AI recommendations based on parsed resume skills, verified credentials, and compatibility signals."
      >
        {matchedJobs.length > 0 ? (
          <div className="grid gap-4 xl:grid-cols-3">
            {matchedJobs.map((match) => {
              const skills = [
                ...match.requiredSkillMatches,
                ...match.preferredSkillMatches,
              ];
              const indicators = [
                `${match.requiredSkillMatches.length} required skills matched`,
                `${match.preferredSkillMatches.length} preferred skills matched`,
              ];

              return (
                <Card
                  key={match.job.id}
                  className="transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <CardContent className="grid gap-5 p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-lg font-semibold text-slate-950">
                          {match.job.title}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {match.job.company}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-100 px-3 py-2 text-center">
                        <p className="text-xl font-bold text-primary">
                          {match.matchScore}%
                        </p>
                        <p className="text-[11px] font-medium text-slate-500">
                          match
                        </p>
                      </div>
                    </div>
                    <ProgressBar value={match.matchScore} />
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill, index) => (
                        <Badge key={`${skill}-${index}`} variant="outline">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                    <div className="grid gap-2">
                      {indicators.map((indicator) => (
                        <div
                          key={indicator}
                          className="flex items-center gap-2 text-sm text-slate-600"
                        >
                          <BrainCircuit
                            className="h-4 w-4 text-primary"
                            aria-hidden="true"
                          />
                          {indicator}
                        </div>
                      ))}
                    </div>
                    {applyMutation.error &&
                    applyMutation.variables === match.job.id ? (
                      <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
                        {getErrorMessage(applyMutation.error)}
                      </p>
                    ) : null}
                    <Button
                      variant={
                        appliedJobIds.has(match.job.id) ? "secondary" : "outline"
                      }
                      disabled={
                        appliedJobIds.has(match.job.id) ||
                        (applyMutation.isPending &&
                          applyMutation.variables === match.job.id)
                      }
                      onClick={() => applyMutation.mutate(match.job.id)}
                    >
                      <BriefcaseBusiness
                        className="mr-2 h-4 w-4"
                        aria-hidden="true"
                      />
                      {appliedJobIds.has(match.job.id)
                        ? "Applied"
                        : applyMutation.isPending &&
                            applyMutation.variables === match.job.id
                          ? "Applying..."
                          : "Apply for Job"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={BriefcaseBusiness}
            title="No recommended jobs yet"
            description="Upload a resume and wait for active employer jobs to generate matches."
          />
        )}
      </DashboardSection>

      <DashboardSection
        eyebrow="Privacy control"
        title="Employer Requests"
        description="Consent-first access requests keep identity sharing explicit and candidate-controlled."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {consentRequestsQuery.error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 lg:col-span-2">
              {getErrorMessage(consentRequestsQuery.error)}
            </p>
          ) : consentRequestsQuery.isLoading ? (
            <p className="text-sm text-slate-500 lg:col-span-2">
              Loading employer requests...
            </p>
          ) : pendingRequests.length > 0 ? (
            pendingRequests.map((request) => {
              const employerName = getConsentEmployerName(request);
              const isApproving =
                approveConsentMutation.isPending &&
                approveConsentMutation.variables === request.id;
              const isRejecting =
                rejectConsentMutation.isPending &&
                rejectConsentMutation.variables === request.id;

              return (
                <Card key={request.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-primary">
                        <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-slate-950">
                              {employerName}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              {formatConsentTime(request.requestedAt)}
                            </p>
                          </div>
                          <StatusBadge status="pending" />
                        </div>
                        <p className="mt-4 text-sm leading-6 text-slate-600">
                          {getConsentRequestedFields(request)}
                        </p>
                        <p className="mt-3 text-[13px] leading-5 text-slate-500">
                          {getConsentReason(request)} Approving reveals only
                          the listed fields. You can revoke access from consent
                          settings.
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3">
                          <Button
                            size="sm"
                            disabled={isApproving || isRejecting}
                            onClick={() => approveConsent(request.id, employerName)}
                          >
                            <ShieldCheck
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            {isApproving ? "Approving..." : "Approve"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isApproving || isRejecting}
                            onClick={() => rejectConsent(request.id, employerName)}
                          >
                            <XCircle
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            {isRejecting ? "Rejecting..." : "Reject"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          ) : (
            <div className="lg:col-span-2">
              <EmptyState
                icon={LockKeyhole}
                title="No pending employer requests"
                description="New backend access requests will appear here for review."
              />
            </div>
          )}
        </div>
      </DashboardSection>

      <DashboardSection
        eyebrow="Consent history"
        title="Recent Consent Decisions"
        description="A public-audit-friendly trail of candidate-controlled access decisions for the demo flow."
      >
        {completedRequests.length > 0 ? (
          <div className="grid gap-3">
            {completedRequests.map((request) => (
              <Card key={request.id} className="transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">
                      {getConsentEmployerName(request)}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {getConsentRequestedFields(request)}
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
            title="No consent decisions yet"
            description="Approved and rejected access requests will appear here after candidate review."
          />
        )}
      </DashboardSection>

      <Modal open={resumeModalOpen} title="Upload Resume" onClose={() => setResumeModalOpen(false)}>
        <div className="grid gap-5">
          <div
            className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-primary/40 hover:bg-white"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              selectResume(event.dataTransfer.files[0]);
            }}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gold/10 text-brand-slate">
              <UploadCloud className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-950">Drop resume here or choose a file</p>
            <p className="mt-2 text-[13px] leading-5 text-slate-500">PDF only. Maximum file size 5 MB.</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              onChange={(event) => selectResume(event.target.files?.[0])}
            />
            <Button type="button" variant="outline" className="mt-5" onClick={() => fileInputRef.current?.click()}>
              <FileUp className="mr-2 h-4 w-4" aria-hidden="true" />
              Choose Resume
            </Button>
          </div>

          {selectedResume ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-primary">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-950">{selectedResume.name}</p>
                  <p className="mt-1 text-[13px] text-slate-500">{formatFileSize(selectedResume.size)}</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand-gold transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {uploadedResume ? (
            <div className="rounded-2xl border border-brand-gold/30 bg-brand-gold/10 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-brand-slate" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-slate-950">Current resume</p>
                  <p className="mt-1 text-[13px] leading-5 text-slate-600">
                    {uploadedResume.fileName} - {uploadedResume.fileSize} - parsed at {uploadedResume.parsedAt}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {resumeError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] leading-5 text-red-700">
              {resumeError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setResumeModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!selectedResume || isParsingResume || resumeUpload.isPending}
              onClick={uploadSelectedResume}
            >
              {isParsingResume || resumeUpload.isPending
                ? "Uploading Resume..."
                : "Upload Resume"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

type CandidateResumeSectionProps = {
  resumes: Resume[];
  loading: boolean;
  uploading: boolean;
  error: string | null;
  onUpload: (file: File | null) => void;
};

function CandidateResumeSection({
  resumes,
  loading,
  uploading,
  error,
  onUpload,
}: CandidateResumeSectionProps) {
  const latestResume = resumes[0];
  const extractedSkills = latestResume?.extractedSkills?.length
    ? latestResume.extractedSkills
    : latestResume?.skills.map((name) => ({ name, category: "skill", confidence: 90 })) ?? [];

  return (
    <div className="grid gap-6">
      <DashboardSection
        eyebrow="Resume integration"
        title="Upload Resume"
        description="Upload a PDF resume and DrukCred will extract skills locally using keyword matching."
      >
        <Card>
          <CardContent className="grid gap-5 p-6 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6">
              <label className="block text-sm font-semibold text-slate-950">
                Resume PDF
              </label>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Accepted format: PDF up to 5MB. Parsing is best-effort; if the
                PDF parser cannot read the file, the upload still succeeds with
                a safe fallback.
              </p>
              <Input
                type="file"
                accept="application/pdf"
                className="mt-5"
                disabled={uploading}
                onChange={(event) => onUpload(event.target.files?.[0] ?? null)}
              />
              {error ? (
                <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}
              <Button className="mt-5" disabled={uploading} type="button">
                <FileUp className="mr-2 h-4 w-4" aria-hidden="true" />
                {uploading ? "Uploading..." : "Choose PDF to Upload"}
              </Button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-sm font-semibold text-slate-950">
                Extracted Skills
              </p>
              {loading ? (
                <p className="mt-4 text-sm text-slate-500">Loading resume history...</p>
              ) : extractedSkills.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {extractedSkills.map((skill) => (
                    <Badge key={`${skill.name}-${skill.category}`} variant="outline">
                      {skill.name}
                      {skill.confidence ? ` - ${skill.confidence}%` : ""}
                    </Badge>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={FileUp}
                  title="No resume uploaded"
                  description="Upload a resume PDF to extract skills and improve candidate-job matching."
                />
              )}
              {latestResume?.summary ? (
                <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                  {latestResume.summary}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </DashboardSection>

      <DashboardSection eyebrow="History" title="Resume History">
        <div className="grid gap-3">
          {resumes.length > 0 ? (
            resumes.map((resume) => (
              <Card key={resume.id}>
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">{resume.fileName}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Uploaded {new Date(resume.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {resume.skills.slice(0, 6).map((skill) => (
                      <Badge key={skill} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState
              icon={FileUp}
              title="No resume history"
              description="Your uploaded resumes and extracted skills will appear here."
            />
          )}
        </div>
      </DashboardSection>
    </div>
  );
}

function CandidateCredentialSection({
  credentials,
  loading,
  error,
}: {
  credentials: Credential[];
  loading: boolean;
  error: string | null;
}) {
  return (
    <DashboardSection
      eyebrow="Credential portfolio"
      title="My Credentials"
      description="Credentials issued by approved institutions, including hashes and public verification URLs."
    >
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading credentials...</p>
      ) : credentials.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {credentials.map((credential) => (
            <Card key={credential.id}>
              <CardContent className="grid gap-5 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-slate-950">
                      {credential.title}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      {credential.institutionName ?? "Verified issuer"}
                    </p>
                  </div>
                  <StatusBadge status={credential.status} />
                </div>
                <div className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <p>Course: {credential.courseName ?? "Not specified"}</p>
                  <p>
                    Percentage:{" "}
                    {credential.gpa ?? credential.cgpa ?? "Not provided"}
                  </p>
                  {credential.schemaName ? (
                    <p>Schema: {credential.schemaName}</p>
                  ) : null}
                  {credential.schemaId ? (
                    <p className="break-all font-mono text-[12px] text-slate-500">
                      Schema ID: {credential.schemaId}
                    </p>
                  ) : null}
                  {credential.schemaAttributes &&
                  credential.schemaAttributes.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-2">
                      {credential.schemaAttributes.map((attribute) => (
                        <Badge key={attribute} variant="outline">
                          {attribute}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                  <p className="break-all font-mono text-[12px] text-slate-500">
                    Hash: {credential.hash.slice(0, 32)}...
                  </p>
                </div>
                <a
                  href={credential.verificationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center text-sm font-semibold text-primary hover:underline"
                >
                  Open verification
                  <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={BadgeCheck}
          title="No credentials yet"
          description="Issued credentials from institutions will appear here with hash and verification details."
        />
      )}
    </DashboardSection>
  );
}

function CandidateEmployerRequestsSection({
  pendingRequests,
  completedRequests,
  loading,
  error,
  approvingId,
  rejectingId,
  onApprove,
  onReject,
}: {
  pendingRequests: ConsentRequest[];
  completedRequests: ConsentRequest[];
  loading: boolean;
  error: string | null;
  approvingId: string | null | undefined;
  rejectingId: string | null | undefined;
  onApprove: (id: string, employerName: string) => void;
  onReject: (id: string, employerName: string) => void;
}) {
  return (
    <div className="grid gap-6">
      <DashboardSection
        eyebrow="Privacy control"
        title="Employer Requests"
        description="Review employer requests before your profile, contact details, resume summary, or credential portfolio are shared."
      >
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : loading ? (
          <p className="text-sm text-slate-500">Loading employer requests...</p>
        ) : pendingRequests.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {pendingRequests.map((request) => {
              const employerName = getConsentEmployerName(request);
              const isApproving = approvingId === request.id;
              const isRejecting = rejectingId === request.id;

              return (
                <Card key={request.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-primary">
                        <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-slate-950">
                              {employerName}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              {formatConsentTime(request.requestedAt)}
                            </p>
                          </div>
                          <StatusBadge status="pending" />
                        </div>
                        <p className="mt-4 text-sm leading-6 text-slate-600">
                          {getConsentRequestedFields(request)}
                        </p>
                        <p className="mt-3 text-[13px] leading-5 text-slate-500">
                          {getConsentReason(request)}
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3">
                          <Button
                            size="sm"
                            disabled={isApproving || isRejecting}
                            onClick={() => onApprove(request.id, employerName)}
                          >
                            <ShieldCheck
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            {isApproving ? "Approving..." : "Approve"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isApproving || isRejecting}
                            onClick={() => onReject(request.id, employerName)}
                          >
                            <XCircle
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            {isRejecting ? "Rejecting..." : "Reject"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={LockKeyhole}
            title="No pending employer requests"
            description="New access and verification requests from employers will appear here."
          />
        )}
      </DashboardSection>

      <DashboardSection
        eyebrow="Consent history"
        title="Recent Consent Decisions"
        description="Approved and rejected employer access decisions are kept visible for review."
      >
        {completedRequests.length > 0 ? (
          <div className="grid gap-3">
            {completedRequests.map((request) => (
              <Card key={request.id}>
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">
                      {getConsentEmployerName(request)}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {getConsentRequestedFields(request)}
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
            title="No consent decisions yet"
            description="Consent decisions will appear here after you review employer requests."
          />
        )}
      </DashboardSection>
    </div>
  );
}

function CandidateApplicationsSection({
  applications,
  loading,
  error,
}: {
  applications: ApplicationWithJob[];
  loading: boolean;
  error: string | null;
}) {
  return (
    <DashboardSection
      eyebrow="Applications"
      title="My Job Applications"
      description="Track jobs you applied for from employer postings."
    >
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading applications...</p>
      ) : applications.length > 0 ? (
        <div className="grid gap-3">
          {applications.map(({ application, job }) => (
            <Card key={application.id}>
              <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="font-semibold text-slate-950">{job.title}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {job.company} - {job.location ?? "Bhutan"}
                  </p>
                  <p className="mt-2 text-[13px] text-slate-500">
                    Applied {new Date(application.createdAt).toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={application.status} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={BriefcaseBusiness}
          title="No job applications yet"
          description="Apply for recommended jobs from the dashboard. Your applications will appear here."
        />
      )}
    </DashboardSection>
  );
}

type CandidateDegreeRequestsSectionProps = {
  requests: DegreeRequest[];
  loading: boolean;
  error: string | null;
  creating: boolean;
  createError: string | null;
  onCreate: (input: CreateDegreeRequestInput) => void;
  claimingRequestId: string | null;
  claiming: boolean;
  claimError: string | null;
  onStartNdiClaim: (requestId: string) => void;
};

function CandidateDegreeRequestsSection({
  requests,
  loading,
  error,
  creating,
  createError,
  onCreate,
  claimingRequestId,
  claiming,
  claimError,
  onStartNdiClaim,
}: CandidateDegreeRequestsSectionProps) {
  const [form, setForm] = useState<CreateDegreeRequestInput>({
    requestType: "degree",
    programName: "Computer Science",
    sourceInstitution: "",
    sourceDegreeTitle: "",
    targetCredentialTitle: "Academic Certificate",
    gradingCountry: null,
    gradingScale: null,
    gradeValue: null,
    notes: "",
  });

  const approvedRequests = requests.filter(
    (request) => request.status === "approved",
  );
  const selectedCountry = form.gradingCountry ?? "india";
  const scaleOptions = gradeScaleOptionsByCountry[selectedCountry];
  const conversionPreview = useMemo(() => {
    if (
      form.requestType !== "degree_conversion" ||
      !form.gradingCountry ||
      !form.gradingScale ||
      !form.gradeValue
    ) {
      return null;
    }

    return convertGradeToPercentagePreview({
      country: form.gradingCountry,
      scale: form.gradingScale,
      value: form.gradeValue,
    });
  }, [
    form.gradeValue,
    form.gradingCountry,
    form.gradingScale,
    form.requestType,
  ]);

  function updateForm<K extends keyof CreateDegreeRequestInput>(
    key: K,
    value: CreateDegreeRequestInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateRequestType(requestType: CreateDegreeRequestInput["requestType"]) {
    setForm((current) => ({
      ...current,
      requestType,
      gradingCountry:
        requestType === "degree_conversion"
          ? current.gradingCountry ?? "india"
          : null,
      gradingScale:
        requestType === "degree_conversion"
          ? current.gradingScale ?? "india_10_point_cgpa"
          : null,
      gradeValue: requestType === "degree_conversion" ? current.gradeValue ?? "" : null,
    }));
  }

  function updateGradingCountry(
    gradingCountry: NonNullable<CreateDegreeRequestInput["gradingCountry"]>,
  ) {
    setForm((current) => ({
      ...current,
      gradingCountry,
      gradingScale: gradeScaleOptionsByCountry[gradingCountry][0].value,
    }));
  }

  return (
    <div className="grid gap-6">
      <DashboardSection
        eyebrow="Degree request"
        title="Request Degree / Degree Conversion"
        description="Submit a request to your institution. Approved requests become ready for the NDI Academic Certificate issuing flow."
      >
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader>
              <CardTitle>New Request</CardTitle>
              <CardDescription>
                This creates a pending request for the issuer dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  onCreate(form);
                }}
              >
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Request type
                  </label>
                  <select
                    className="mt-2 flex h-11 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    value={form.requestType}
                    onChange={(event) =>
                      updateRequestType(
                        event.target.value as CreateDegreeRequestInput["requestType"],
                      )
                    }
                  >
                    <option value="degree">Request Degree</option>
                    <option value="degree_conversion">
                      Degree Conversion
                    </option>
                  </select>
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Program name
                  </label>
                  <Input
                    className="mt-2"
                    value={form.programName}
                    onChange={(event) =>
                      updateForm("programName", event.target.value)
                    }
                    placeholder="Computer Science"
                    required
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-[13px] font-medium text-slate-600">
                      Source institution
                    </label>
                    <Input
                      className="mt-2"
                      value={form.sourceInstitution ?? ""}
                      onChange={(event) =>
                        updateForm("sourceInstitution", event.target.value)
                      }
                      placeholder="Royal Thimphu College"
                    />
                  </div>
                  <div>
                    <label className="text-[13px] font-medium text-slate-600">
                      Source degree title
                    </label>
                    <Input
                      className="mt-2"
                      value={form.sourceDegreeTitle ?? ""}
                      onChange={(event) =>
                        updateForm("sourceDegreeTitle", event.target.value)
                      }
                      placeholder="Bachelor of Computer Science"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Target credential
                  </label>
                  <Input
                    className="mt-2"
                    value={form.targetCredentialTitle}
                    onChange={(event) =>
                      updateForm("targetCredentialTitle", event.target.value)
                    }
                    required
                  />
                </div>
                {form.requestType === "degree_conversion" ? (
                  <div className="grid gap-4 rounded-2xl border border-primary/15 bg-primary/5 p-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">
                        Grade conversion standardization
                      </p>
                      <p className="mt-1 text-[13px] leading-5 text-slate-500">
                        Convert the submitted GPA, CGPA, WAM, percentage, or
                        letter grade into the Bhutan percentage used for issuer
                        review.
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="text-[13px] font-medium text-slate-600">
                          Country
                        </label>
                        <select
                          className="mt-2 flex h-11 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                          value={selectedCountry}
                          onChange={(event) =>
                            updateGradingCountry(
                              event.target
                                .value as NonNullable<
                                CreateDegreeRequestInput["gradingCountry"]
                              >,
                            )
                          }
                          required
                        >
                          {gradeCountryOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[13px] font-medium text-slate-600">
                          Grading scale
                        </label>
                        <select
                          className="mt-2 flex h-11 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                          value={form.gradingScale ?? scaleOptions[0].value}
                          onChange={(event) =>
                            updateForm(
                              "gradingScale",
                              event.target
                                .value as CreateDegreeRequestInput["gradingScale"],
                            )
                          }
                          required
                        >
                          {scaleOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[13px] font-medium text-slate-600">
                          Grade value
                        </label>
                        <Input
                          className="mt-2"
                          value={form.gradeValue ?? ""}
                          onChange={(event) =>
                            updateForm("gradeValue", event.target.value)
                          }
                          placeholder={
                            form.gradingScale === "canada_letter_grade"
                              ? "A"
                              : "8.2"
                          }
                          required
                        />
                      </div>
                    </div>
                    {conversionPreview ? (
                      <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3">
                        <p className="text-sm font-semibold text-slate-950">
                          Standardized percentage:{" "}
                          {conversionPreview.convertedPercentage.toFixed(2)}%
                        </p>
                        <p className="mt-1 text-[13px] text-slate-500">
                          {conversionPreview.conversionFormula}
                        </p>
                      </div>
                    ) : form.gradeValue ? (
                      <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
                        Enter a valid value for the selected grading scale.
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Notes
                  </label>
                  <textarea
                    className="mt-2 flex min-h-24 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    value={form.notes ?? ""}
                    onChange={(event) => updateForm("notes", event.target.value)}
                    placeholder="Add graduation year, conversion reason, or supporting context."
                  />
                </div>
                {createError ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {createError}
                  </p>
                ) : null}
                <Button type="submit" disabled={creating}>
                  <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                  {creating ? "Submitting..." : "Submit Request"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Academic Certificate Issuing State</CardTitle>
              <CardDescription>
                Approved requests are ready for the next NDI issuer integration.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {approvedRequests.length > 0 ? (
                approvedRequests.map((request) => (
                  <div
                    key={request.id}
                    className="rounded-2xl border border-primary/20 bg-slate-50 p-5"
                  >
                    <div className="flex items-start gap-4">
                      <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-white">
                        <Stamp className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-950">
                          Ready for Academic Certificate issuance
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-500">
                          {request.targetCredentialTitle} for{" "}
                          {request.programName} has issuer approval. The next
                          integration step can start the NDI issuing flow from
                          this state.
                        </p>
                        {request.convertedPercentage != null ? (
                          <p className="mt-2 text-sm font-semibold text-primary">
                            Standardized percentage:{" "}
                            {request.convertedPercentage.toFixed(2)}%
                          </p>
                        ) : null}
                        <Button
                          className="mt-4"
                          disabled={claiming}
                          onClick={() => onStartNdiClaim(request.id)}
                        >
                          {claiming && claimingRequestId === request.id
                            ? "Starting..."
                            : "Start NDI Issuing Flow"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  icon={GraduationCap}
                  title="No approved degree requests yet"
            description="Once an institution approves your request, this panel will show the Academic Certificate issuance handoff."
                />
              )}
              {claimError ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {claimError}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </DashboardSection>

      <DashboardSection eyebrow="Request history" title="My Degree Requests">
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : loading ? (
          <p className="text-sm text-slate-500">Loading degree requests...</p>
        ) : requests.length > 0 ? (
          <div className="grid gap-3">
            {requests.map((request) => (
              <Card key={request.id}>
                <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-950">
                        {request.targetCredentialTitle}
                      </p>
                      <StatusBadge status={request.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {request.requestType === "degree"
                        ? "Degree request"
                        : "Degree conversion"}{" "}
                      for {request.programName}
                    </p>
                    {request.convertedPercentage != null ? (
                      <p className="mt-1 text-[13px] text-primary">
                        {formatGradeCountry(request.gradingCountry) ??
                          "Foreign"}{" "}
                        {formatGradeScale(request.gradingScale) ??
                          "grading scale"}{" "}
                        {request.gradeValue
                          ? `(${request.gradeValue})`
                          : ""}{" "}
                        converted to {request.convertedPercentage.toFixed(2)}%
                      </p>
                    ) : null}
                    <p className="mt-1 text-[13px] text-slate-500">
                      Institution: {request.institutionName ?? "Assigned issuer"}
                    </p>
                  </div>
                  <div className="text-sm text-slate-500 lg:text-right">
                    Requested {new Date(request.requestedAt).toLocaleString()}
                    {request.reviewedAt ? (
                      <p className="mt-1">
                        Reviewed {new Date(request.reviewedAt).toLocaleString()}
                      </p>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FileCheck2}
            title="No degree requests"
            description="Create a degree or degree conversion request to send it to your institution for approval."
          />
        )}
      </DashboardSection>
    </div>
  );
}

function NdiClaimModal({
  session,
  error,
  onClose,
}: {
  session: NdiCredentialClaimSession | null;
  error: string | null;
  onClose: () => void;
}) {
  const isCredentialOfferReady =
    session?.status === "credential_offer_created" ||
    session?.status === "accepted";
  const qrCodeDataUrl = isCredentialOfferReady
    ? session?.credInviteQrCodeDataUrl
    : session?.proofQrCodeDataUrl;
  const qrPayload = isCredentialOfferReady
    ? session?.credInviteURL
    : session?.proofQrPayload;
  const deepLinkURL = isCredentialOfferReady
    ? session?.credentialOfferDeepLinkURL
    : session?.deepLinkURL;

  return (
    <Modal open={Boolean(session)} title="Claim Academic Certificate" onClose={onClose}>
      {session ? (
        <div className="grid gap-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
            {qrCodeDataUrl ? (
              <Image
                src={qrCodeDataUrl}
                alt={
                  isCredentialOfferReady
                    ? "Bhutan NDI credential offer QR code"
                    : "Bhutan NDI holder DID discovery QR code"
                }
                width={224}
                height={224}
                unoptimized
                className="mx-auto h-56 w-56 rounded-xl bg-white p-2 shadow-sm"
              />
            ) : (
              <div className="mx-auto grid h-56 w-56 place-items-center rounded-xl bg-white p-2 text-sm text-slate-500 shadow-sm">
                Preparing QR...
              </div>
            )}
            <p className="mt-4 text-sm font-semibold text-slate-900">
              {isCredentialOfferReady
                ? "Accept Academic Certificate"
                : "Confirm identity to receive credential"}
            </p>
            <p className="mt-1 text-[13px] leading-5 text-slate-500">
              {isCredentialOfferReady
                ? "Scan this credential offer QR with the Bhutan NDI Demo app and accept the Academic Certificate."
                : "Scan this proof request first. DrukCred reads only the wallet holder DID, then creates the credential offer."}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold text-slate-900">
              {isCredentialOfferReady ? "Credential offer" : "Holder DID discovery"}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {isCredentialOfferReady
                ? "This QR encodes the exact credInviteURL returned by the NDI issue-credential API."
                : "This QR encodes the proofRequestURL used to discover the holderDID needed by the NDI issuer API."}
            </p>
            {deepLinkURL ? (
              <a
                href={deepLinkURL}
                className="mt-4 inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Open Bhutan NDI Demo app
              </a>
            ) : null}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                {isCredentialOfferReady ? "credInviteURL" : "proofRequestURL"}
              </p>
              <p className="mt-1 break-all font-mono text-[12px] leading-5 text-slate-600">
                {qrPayload ?? "Waiting for NDI response..."}
              </p>
            </div>
            {session.credentialData ? (
              <div className="mt-4 grid gap-2 rounded-xl border border-primary/15 bg-primary/5 p-3 text-sm">
                {Object.entries(session.credentialData).map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-4">
                    <span className="text-slate-500">{key}</span>
                    <span className="text-right font-medium text-slate-900">
                      {String(value)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
            {!session.natsSubscribed ? (
              <p className="mt-3 rounded-xl border border-brand-gold/30 bg-brand-gold/10 px-3 py-2 text-[13px] leading-5 text-slate-700">
                QR creation is real, but this flow needs NDI_NATS_NKEY so wallet events can reach this API.
              </p>
            ) : null}
            {session.error || error ? (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] leading-5 text-red-700">
                {session.error ?? error}
              </p>
            ) : null}
            <p className="mt-3 text-[13px] text-slate-500">
              Expires at{" "}
              {new Intl.DateTimeFormat("en", {
                hour: "2-digit",
                minute: "2-digit",
              }).format(new Date(session.expiresAt))}
            </p>
          </div>

          <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 text-center">
            <p className="text-sm font-semibold text-primary">
              {session.status === "holder_did_pending"
                ? "Waiting for identity confirmation"
                : session.status === "credential_offer_created"
                  ? "Credential offer ready"
                  : session.status === "accepted"
                    ? "Credential accepted"
                    : session.status === "failed"
                      ? "Credential claim failed"
                      : "Credential claim expired"}
            </p>
            <p className="mt-1 text-[13px] leading-5 text-slate-500">
              {session.status === "holder_did_pending"
                ? "Approve the first request in the NDI app. This page will automatically switch to the credential offer QR."
                : session.status === "credential_offer_created"
                  ? "Scan the credential offer QR and accept it in your Bhutan NDI wallet."
                  : session.status === "accepted"
                    ? "The NDI event stream reported acceptance for this credential offer."
                    : "Close this window and start a new issuing flow if needed."}
            </p>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
