"use client";

import {
  BadgeCheck,
  BrainCircuit,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  FileUp,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useRef, useState } from "react";

import {
  DashboardSection,
  ProgressBar,
  ProgressRing,
} from "@/features/dashboard/components/dashboard-section";
import { candidateMock } from "@/features/dashboard/data/day2-mock-data";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Modal } from "@/components/ui/modal";
import { getNavItem } from "@/constants/navigation";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { useConsentStore } from "@/store/consent-store";
import { useToastStore } from "@/store/toast-store";

type LocalResume = {
  fileName: string;
  fileSize: string;
  parsedAt: string;
};

const acceptedResumeTypes = [".pdf", ".doc", ".docx"];
const maxResumeSize = 5 * 1024 * 1024;

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function CandidateDashboard() {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("candidate", activeSlug);
  const { requests, approveRequest, rejectRequest, restoreDemoRequests } = useConsentStore();
  const addToast = useToastStore((state) => state.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [selectedResume, setSelectedResume] = useState<File | null>(null);
  const [uploadedResume, setUploadedResume] = useState<LocalResume | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isParsingResume, setIsParsingResume] = useState(false);
  const pendingRequests = requests.filter((request) => request.status === "pending");
  const completedRequests = requests.filter((request) => request.status !== "pending");
  const resumeStatusLabel = uploadedResume ? `${uploadedResume.fileName} parsed locally` : candidateMock.profile.resumeStatus;

  function selectResume(file: File | undefined) {
    if (!file) {
      return;
    }

    const fileName = file.name.toLowerCase();
    const isAccepted = acceptedResumeTypes.some((type) => fileName.endsWith(type));

    if (!isAccepted) {
      setResumeError("Upload a PDF, DOC, or DOCX resume.");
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

  function parseResumeLocally() {
    if (!selectedResume) {
      setResumeError("Choose a resume file first.");
      return;
    }

    setIsParsingResume(true);
    setUploadProgress(70);

    window.setTimeout(() => {
      const parsedResume = {
        fileName: selectedResume.name,
        fileSize: formatFileSize(selectedResume.size),
        parsedAt: new Intl.DateTimeFormat("en", {
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date()),
      };

      setUploadedResume(parsedResume);
      setUploadProgress(100);
      setIsParsingResume(false);
      setResumeModalOpen(false);
      addToast({
        tone: "success",
        title: "Resume Uploaded",
        description: `${parsedResume.fileName} was parsed locally for the demo.`,
      });
    }, 700);
  }

  function approveConsent(id: string, employerName: string) {
    approveRequest(id);
    addToast({
      tone: "success",
      title: "Consent Approved",
      description: `${employerName} can now view the approved profile details.`,
    });
  }

  function rejectConsent(id: string, employerName: string) {
    rejectRequest(id);
    addToast({
      tone: "info",
      title: "Consent Rejected",
      description: `${employerName} will continue seeing anonymized candidate data only.`,
    });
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
                {candidateMock.profile.name}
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
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <ProgressRing
                value={uploadedResume ? 94 : candidateMock.profile.completion}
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
              ["Resume clarity", uploadedResume ? 94 : 86],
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
          {candidateMock.credentials.map((credential) => (
            <Card
              key={credential.title}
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
          {candidateMock.matches.map((match) => (
            <Card
              key={match.title}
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
                  {match.skills.map((skill) => (
                    <Badge key={skill} variant="outline">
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
                <Button variant="outline">
                  <BriefcaseBusiness
                    className="mr-2 h-4 w-4"
                    aria-hidden="true"
                  />
                  View Job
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
              <Card key={request.id}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-primary">
                      <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-950">{request.employerName}</p>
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
                        {request.reason}{" "}
                        Approving reveals only the listed fields. You can revoke
                        access from consent settings.
                      </p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Button
                          size="sm"
                          onClick={() => approveConsent(request.id, request.employerName)}
                        >
                          <ShieldCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => rejectConsent(request.id, request.employerName)}
                        >
                          <XCircle className="mr-2 h-4 w-4" aria-hidden="true" />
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
                onAction={() => {
                  restoreDemoRequests();
                  addToast({
                    tone: "info",
                    title: "Demo Requests Restored",
                    description: "Pending consent requests are available for another walkthrough.",
                  });
                }}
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
                    <p className="font-semibold text-slate-950">{request.employerName}</p>
                    <p className="mt-1 text-sm text-slate-500">{request.requested}</p>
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
            <p className="mt-2 text-[13px] leading-5 text-slate-500">PDF, DOC, or DOCX. Maximum file size 5 MB.</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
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
            <Button type="button" disabled={!selectedResume || isParsingResume} onClick={parseResumeLocally}>
              {isParsingResume ? "Parsing Resume..." : "Save Resume"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
