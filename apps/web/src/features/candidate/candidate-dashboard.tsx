"use client";

import {
  BadgeCheck,
  BrainCircuit,
  BriefcaseBusiness,
  ExternalLink,
  FileUp,
  LockKeyhole,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  DashboardSection,
  ProgressBar,
  ProgressRing,
} from "@/features/dashboard/components/dashboard-section";
import { candidateMock } from "@/features/dashboard/data/day2-mock-data";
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
import { EmptyState } from "@/components/shared/empty-state";
import { getNavItem } from "@/constants/navigation";
import { useAuthStore } from "@/features/auth/store";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { getErrorMessage } from "@/services/api-client";
import {
  applyToJob,
  fetchCandidateJobMatches,
  fetchMyApplications,
  fetchMyCredentials,
  fetchMyResumes,
  uploadResume,
} from "@/services/phase2-service";
import type { ApplicationWithJob, Credential, MatchedJob, Resume } from "@/types";

export function CandidateDashboard() {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("candidate", activeSlug);
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [handledRequests, setHandledRequests] = useState<
    Record<string, "approved" | "rejected">
  >({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const pendingRequests = candidateMock.requests.filter(
    (request) => !handledRequests[request.employer],
  );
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
  const resumes = resumesQuery.data ?? [];
  const credentials = credentialsQuery.data ?? [];
  const matchedJobs = matchedJobsQuery.data ?? [];
  const applications = applicationsQuery.data ?? [];
  const appliedJobIds = new Set(
    applications.map((row) => row.application.jobId),
  );
  const latestResume = resumes[0];

  function handleResumeFile(file: File | null) {
    if (!file) {
      return;
    }

    resumeUpload.mutate(file);
  }

  if (activeSlug === "resume") {
    return (
      <CandidateResumeSection
        resumes={resumes}
        loading={resumesQuery.isLoading}
        uploading={resumeUpload.isPending}
        error={uploadError ?? (resumesQuery.error ? getErrorMessage(resumesQuery.error) : null)}
        onUpload={handleResumeFile}
      />
    );
  }

  if (activeSlug === "my-credentials") {
    return (
      <CandidateCredentialSection
        credentials={credentials}
        loading={credentialsQuery.isLoading}
        error={credentialsQuery.error ? getErrorMessage(credentialsQuery.error) : null}
      />
    );
  }

  if (activeSlug === "applications") {
    return (
      <CandidateApplicationsSection
        applications={applications}
        loading={applicationsQuery.isLoading}
        error={applicationsQuery.error ? getErrorMessage(applicationsQuery.error) : null}
      />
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
                {user?.name ?? candidateMock.profile.name}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {candidateMock.profile.role} based in{" "}
                {candidateMock.profile.location}. AI-ready profile with verified
                credentials and candidate-controlled sharing.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Badge variant="verified" className="gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {candidateMock.profile.verification}
                </Badge>
                <Badge variant="outline" className="gap-1.5">
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  {latestResume
                    ? `Parsed ${new Date(latestResume.createdAt).toLocaleDateString()}`
                    : candidateMock.profile.resumeStatus}
                </Badge>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button>
                  <FileUp className="mr-2 h-4 w-4" aria-hidden="true" />
                  Upload Resume
                </Button>
                <Button variant="outline">
                  <BadgeCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                  View Credentials
                </Button>
                <Button variant="secondary">
                  <LockKeyhole className="mr-2 h-4 w-4" aria-hidden="true" />
                  Manage Consent
                </Button>
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <ProgressRing
                value={candidateMock.profile.completion}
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
              ["Credential strength", 92],
              ["Resume clarity", 86],
              ["Consent readiness", 78],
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
        eyebrow="Credential portfolio"
        title="Verified Credentials"
        description="Modern credential cards with QR verification status, lifecycle chips, and clear issuer context."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {(credentials.length > 0
            ? credentials.map((credential) => ({
                id: credential.id,
                title: credential.title,
                institution: credential.institutionName ?? "Verified issuer",
                issued: new Date(credential.issuedAt).toLocaleDateString(),
                expires: credential.expiresAt
                  ? new Date(credential.expiresAt).toLocaleDateString()
                  : "No expiry",
                status: credential.status,
                qr: "QR verified",
              }))
            : candidateMock.credentials
                .map((credential, index) => ({
                  ...credential,
                  id: `${credential.title}-${credential.institution}-${index}`,
                }))
          ).map((credential) => (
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
                      {credential.institution}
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
                      {credential.issued}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Expires</span>
                    <span className="font-medium text-slate-900">
                      {credential.expires}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StatusBadge status={credential.status} />
                  <Badge variant="verified" className="gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {credential.qr}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </DashboardSection>

      <DashboardSection
        eyebrow="AI matching"
        title="Recommended Jobs"
        description="Mock AI recommendations based on parsed resume skills, verified credentials, and compatibility signals."
      >
        <div className="grid gap-4 xl:grid-cols-3">
          {(matchedJobs.length > 0
            ? matchedJobs.map((match) => ({
                id: match.job.id,
                jobId: match.job.id,
                title: match.job.title,
                employer: match.job.company,
                match: match.matchScore,
                skills: [...match.requiredSkillMatches, ...match.preferredSkillMatches],
                indicators: [
                  `${match.requiredSkillMatches.length} required skills matched`,
                  `${match.preferredSkillMatches.length} preferred skills matched`,
                ],
              }))
            : candidateMock.matches.map((match, index) => ({
                ...match,
                id: `${match.title}-${match.employer}-${index}`,
                jobId: null,
              }))
          ).map((match) => (
            <Card
              key={match.id}
              className="transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <CardContent className="grid gap-5 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-slate-950">
                      {match.title}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {match.employer}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 px-3 py-2 text-center">
                    <p className="text-xl font-bold text-primary">
                      {match.match}%
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      match
                    </p>
                  </div>
                </div>
                <ProgressBar value={match.match} />
                <div className="flex flex-wrap gap-2">
                  {match.skills.map((skill, index) => (
                    <Badge key={`${skill}-${index}`} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                </div>
                <div className="grid gap-2">
                  {match.indicators.map((indicator) => (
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
                {applyMutation.error && applyMutation.variables === match.jobId ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
                    {getErrorMessage(applyMutation.error)}
                  </p>
                ) : null}
                <Button
                  variant={match.jobId && appliedJobIds.has(match.jobId) ? "secondary" : "outline"}
                  disabled={
                    !match.jobId ||
                    appliedJobIds.has(match.jobId) ||
                    (applyMutation.isPending && applyMutation.variables === match.jobId)
                  }
                  onClick={() => {
                    if (match.jobId) {
                      applyMutation.mutate(match.jobId);
                    }
                  }}
                >
                  <BriefcaseBusiness
                    className="mr-2 h-4 w-4"
                    aria-hidden="true"
                  />
                  {match.jobId && appliedJobIds.has(match.jobId)
                    ? "Applied"
                    : applyMutation.isPending && applyMutation.variables === match.jobId
                      ? "Applying..."
                      : "Apply for Job"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </DashboardSection>

      <DashboardSection
        eyebrow="Privacy control"
        title="Employer Requests"
        description="Consent-first access requests keep identity sharing explicit and candidate-controlled."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {pendingRequests.length > 0 ? (
            pendingRequests.map((request) => (
              <Card key={request.employer}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-primary">
                      <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-950">
                            {request.employer}
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            {request.time}
                          </p>
                        </div>
                        <StatusBadge status="pending" />
                      </div>
                      <p className="mt-4 text-sm leading-6 text-slate-600">
                        {request.requested}
                      </p>
                      <p className="mt-3 text-[13px] leading-5 text-slate-500">
                        Approving reveals only the listed fields. You can revoke
                        access from consent settings.
                      </p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Button
                          size="sm"
                          onClick={() =>
                            setHandledRequests((prev) => ({
                              ...prev,
                              [request.employer]: "approved",
                            }))
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setHandledRequests((prev) => ({
                              ...prev,
                              [request.employer]: "rejected",
                            }))
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="lg:col-span-2">
              <EmptyState
                icon={LockKeyhole}
                title="No pending employer requests"
                description="Approved and rejected requests move into consent history. New access requests will appear here for review."
                actionLabel="Restore Demo Requests"
                onAction={() => setHandledRequests({})}
              />
            </div>
          )}
        </div>
      </DashboardSection>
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
                  <p>GPA/CGPA: {credential.gpa ?? credential.cgpa ?? "Not provided"}</p>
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
