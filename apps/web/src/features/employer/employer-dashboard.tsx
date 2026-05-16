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
import { employerMock } from "@/features/dashboard/data/day2-mock-data";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { getErrorMessage } from "@/services/api-client";
import {
  createJob,
  fetchJobMatches,
  fetchJobs,
  type CreateJobInput,
} from "@/services/phase2-service";
import { useConsentStore } from "@/store/consent-store";
import { useToastStore } from "@/store/toast-store";
import type { Job, MatchedCandidate } from "@/types";

export function EmployerDashboard() {
  const activeSlug = useDashboardSection();
  const searchParams = useSearchParams();
  const navItem = getNavItem("employer", activeSlug);
  const queryClient = useQueryClient();
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(
    null,
  );
  const [skills, setSkills] = useState(["React", "TypeScript", "Next.js"]);
  const { requests, requestAccess } = useConsentStore();
  const addToast = useToastStore((state) => state.addToast);
  const modalCandidate = employerMock.candidates.find(
    (candidate) => candidate.code === selectedCandidate,
  );
  const modalRequest = requests.find(
    (request) => request.candidateCode === selectedCandidate,
  );
  const modalIsRevealed =
    Boolean(modalCandidate?.revealed) || modalRequest?.status === "approved";
  const modalCandidateName =
    modalCandidate && "name" in modalCandidate
      ? modalCandidate.name
      : modalCandidate?.code;
  const jobsQuery = useQuery({
    queryKey: ["employer", "jobs"],
    queryFn: fetchJobs,
  });
  const selectedJobId = searchParams.get("jobId") ?? jobsQuery.data?.[0]?.id ?? null;

  if (activeSlug === "job-posts") {
    return (
      <EmployerJobsSection
        jobs={jobsQuery.data ?? []}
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
        jobs={jobsQuery.data ?? []}
        selectedJobId={selectedJobId}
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
          Secure hiring tools with anonymized candidate discovery, credential
          verification, and candidate-controlled profile access.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <InsightCard
          label="Recommended candidates"
          value="18"
          detail="Ranked by AI match fit"
          icon={Users}
        />
        <InsightCard
          label="Open job posts"
          value="5"
          detail="Hiring workflows in progress"
          icon={BriefcaseBusiness}
        />
        <InsightCard
          label="Access requests"
          value="7"
          detail="Consent-controlled profile views"
          icon={LockKeyhole}
          tone="gold"
        />
      </section>

      <DashboardSection
        eyebrow="AI recommendations"
        title="Recommended Candidates"
        description="Identity remains hidden until consent is approved. Employers can evaluate skills and credentials without exposing personal data."
      >
        <div className="grid gap-4 xl:grid-cols-3">
          {employerMock.candidates.map((candidate) => {
            const request = requests.find(
              (item) => item.candidateCode === candidate.code,
            );
            const isRevealed =
              candidate.revealed || request?.status === "approved";
            const requestSent = request?.status === "pending";
            const requestRejected = request?.status === "rejected";

            return (
              <Card
                key={candidate.code}
                className="relative overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <CardContent className="grid gap-5 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-lg font-semibold text-slate-950">
                        {isRevealed ? candidate.name : candidate.code}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {candidate.experience} - {candidate.credentials}{" "}
                        credentials
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-100 px-3 py-2 text-center">
                      <p className="text-xl font-bold text-primary">
                        {candidate.match}%
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        match
                      </p>
                    </div>
                  </div>

                  {!isRevealed ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <LockKeyhole
                          className="h-4 w-4 text-primary"
                          aria-hidden="true"
                        />
                        Identity protected
                      </div>
                      <div className="mt-3 grid gap-2" aria-label="Restricted candidate identity">
                        {[
                          ["Name", candidate.name],
                          ["Email", candidate.email],
                          ["Phone", candidate.phone],
                        ].map(([label, value]) => (
                          <div key={label} className="flex items-center justify-between gap-3 text-sm">
                            <span className="text-slate-500">{label}</span>
                            <span className="select-none rounded bg-slate-200 px-2 py-0.5 font-medium text-slate-700 blur-[3px]" aria-hidden="true">
                              {value}
                            </span>
                          </div>
                        ))}
                      </div>
                      {requestSent ? (
                        <div className="mt-4 rounded-xl border border-brand-gold/30 bg-brand-gold/10 p-3 text-[13px] font-medium text-slate-700">
                          Access request sent. Waiting for candidate consent
                          approval.
                        </div>
                      ) : null}
                      {requestRejected ? (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-[13px] font-medium text-slate-600">
                          Request rejected. Identity remains anonymized.
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-primary/20 bg-slate-50 p-4 transition duration-300">
                      <p className="text-sm font-semibold text-slate-950">
                        <ShieldCheck className="unlock-pop mr-2 inline h-4 w-4 text-brand-gold" aria-hidden="true" />
                        Consent approved
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {candidate.email} - {candidate.phone}
                      </p>
                    </div>
                  )}

                  <ProgressBar value={candidate.match} label="Compatibility" />

                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <Badge key={skill} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                  </div>

                  <Button
                    variant={
                      isRevealed || requestSent ? "outline" : "default"
                    }
                    disabled={requestSent}
                    onClick={() => setSelectedCandidate(candidate.code)}
                  >
                    <ShieldCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                    {requestSent
                      ? "Awaiting Consent"
                      : isRevealed
                        ? "View Profile"
                        : "Request Access"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </DashboardSection>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <DashboardSection
          eyebrow="Job posts"
          title="Create Job"
          description="Modern SaaS form foundation for job posting and AI matching inputs."
        >
          <Card>
            <CardContent className="grid gap-4 p-6">
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Job title
                </label>
                <Input className="mt-2" defaultValue="Frontend Developer" />
              </div>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Description
                </label>
                <Textarea
                  className="mt-2"
                  defaultValue="Build polished government-tech dashboards with React, TypeScript, and TailwindCSS."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Salary range
                  </label>
                  <Input className="mt-2" defaultValue="BTN 45,000 - 70,000" />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Employment type
                  </label>
                  <Input className="mt-2" defaultValue="Full-time" />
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
                  <button
                    type="button"
                    onClick={() => {
                      setSkills((current) =>
                        [...current, "UI Design"].filter(
                          (item, index, list) => list.indexOf(item) === index,
                        ),
                      );
                      addToast({
                        tone: "info",
                        title: "Skill Added",
                        description: "UI Design was added to the mock job requirements.",
                      });
                    }}
                    className="inline-flex items-center rounded-full border border-primary/20 px-3 py-1 text-xs font-semibold text-primary"
                  >
                    <Plus className="mr-1 h-3 w-3" aria-hidden="true" />
                    Add skill
                  </button>
                </div>
              </div>
              <Button
                onClick={() =>
                  addToast({
                    tone: "success",
                    title: "Job Draft Saved",
                    description: "The AI matching inputs are ready for API integration.",
                  })
                }
              >
                <BriefcaseBusiness
                  className="mr-2 h-4 w-4"
                  aria-hidden="true"
                />
                Save Job Draft
              </Button>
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
                Mock credential verification status by candidate.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Trust score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employerMock.verifications.map((verification) => (
                    <TableRow
                      key={`${verification.candidate}-${verification.credential}`}
                    >
                      <TableCell>
                        <p className="font-medium text-slate-900">
                          {verification.candidate}
                        </p>
                        <p className="text-[13px] text-slate-500">
                          {verification.credential}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={verification.status} />
                      </TableCell>
                      <TableCell>{verification.date}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-950">
                            {verification.score}
                          </span>
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${verification.score}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
                    : "This request asks the candidate to approve profile visibility. Identity and contact details remain hidden until consent is granted."}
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
                {modalCandidate?.experience} experience with{" "}
                {modalCandidate?.credentials} verified credentials.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Reason for request
                </label>
                <Textarea
                  className="mt-2"
                  defaultValue={`Requesting profile access for ${selectedCandidate ?? "candidate"} after strong AI match and verified credential fit.`}
                />
              </div>
              <Button
                onClick={() => {
                  if (selectedCandidate && modalCandidate) {
                    requestAccess({
                      candidateCode: selectedCandidate,
                      employerName: "Bhutan Tech Solutions",
                      requested: "Name, email, phone, resume summary, and credential portfolio",
                      reason: `Requesting profile access for ${selectedCandidate} after strong AI match and verified credential fit.`,
                    });
                    addToast({
                      tone: "success",
                      title: "Access Request Sent",
                      description: "The candidate will receive a consent request notification.",
                    });
                  }

                  setSelectedCandidate(null);
                }}
              >
                <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                Send Access Request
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

function splitSkills(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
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
    title: "Frontend Developer",
    description: "Build modern frontend applications using React and TypeScript.",
    location: "Thimphu",
    employmentType: "full_time",
    requiredSkills: "TypeScript, React, HTML, CSS",
    preferredSkills: "Next.js, TailwindCSS",
    minimumGpa: "3.0",
  });
  const jobMutation = useMutation({
    mutationFn: (input: CreateJobInput) => createJob(input),
    onSuccess: onCreated,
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
                jobMutation.mutate({
                  title: form.title,
                  description: form.description,
                  location: form.location,
                  employmentType: form.employmentType,
                  requiredSkills: splitSkills(form.requiredSkills),
                  preferredSkills: splitSkills(form.preferredSkills),
                  minimumGpa: form.minimumGpa || null,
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
                    Minimum GPA
                  </label>
                  <Input
                    className="mt-2"
                    value={form.minimumGpa}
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
                    onChange={(event) =>
                      updateForm("preferredSkills", event.target.value)
                    }
                  />
                </div>
              </div>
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
            description="Create a job to start matching anonymized candidates."
          />
        )}
      </DashboardSection>
    </div>
  );
}

function EmployerMatchesSection({
  jobs,
  selectedJobId,
}: {
  jobs: Job[];
  selectedJobId: string | null;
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
      title="Anonymized Candidate Matches"
      description="Private identity fields remain hidden before consent. Only skills, credentials, and match score are shown."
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
                <AnonymizedCandidateCard key={candidate.candidateId} candidate={candidate} />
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

function AnonymizedCandidateCard({ candidate }: { candidate: MatchedCandidate }) {
  return (
    <Card>
      <CardContent className="grid gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-lg font-semibold text-slate-950">
              {candidate.displayCode ?? candidate.anonymousDisplayCode}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {candidate.credentialTitles.length} verified credential
              {candidate.credentialTitles.length === 1 ? "" : "s"}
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
            <LockKeyhole className="h-4 w-4 text-primary" aria-hidden="true" />
            Identity protected before consent
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Name, NDI ID, email, phone, and resume path are hidden.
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
          {candidate.credentialTitles.map((title) => (
            <div key={title} className="text-sm text-slate-600">
              {title}
            </div>
          ))}
        </div>
        <StatusBadge
          status={candidate.hasConsent || candidate.hasApprovedConsent ? "approved" : "pending"}
          label={candidate.hasConsent || candidate.hasApprovedConsent ? "Consent approved" : "No consent"}
        />
      </CardContent>
    </Card>
  );
}
