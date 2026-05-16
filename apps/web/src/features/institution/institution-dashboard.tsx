"use client";

import {
  BadgeCheck,
  Download,
  FileCheck2,
  FileText,
  Search,
  ShieldCheck,
  Stamp,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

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
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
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
  MiniBars,
  StepIndicator,
} from "@/features/dashboard/components/dashboard-section";
import { useAuthStore } from "@/features/auth/store";
import { institutionMock } from "@/features/dashboard/data/day2-mock-data";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { getErrorMessage } from "@/services/api-client";
import {
  formatGradeCountry,
  formatGradeScale,
} from "@/utils/grade-conversion";
import {
  fetchIssuedCredentials,
  fetchPendingDegreeRequests,
  issueCredential,
  searchCandidateByNdiId,
  updateDegreeRequestStatus,
  type IssueCredentialInput,
} from "@/services/phase2-service";
import { useToastStore } from "@/store/toast-store";
import type { Credential, DegreeRequest, User } from "@/types";

const issuanceSteps = [
  "Candidate Search",
  "Credential Details",
  "Verification Preview",
  "Issue Confirmation",
];
const candidateFilters = [
  "All",
  "Eligible",
  "Needs review",
  "Pending data",
] as const;

export function InstitutionDashboard() {
  const activeSlug = useDashboardSection();
  const normalizedActiveSlug =
    activeSlug === "verification-queue" ? "pending-requests" : activeSlug;
  const navItem = getNavItem("institution", normalizedActiveSlug);
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const [step, setStep] = useState(0);
  const [query, setQuery] = useState("");
  const [candidateFilter, setCandidateFilter] =
    useState<(typeof candidateFilters)[number]>("All");
  const [tableLoading, setTableLoading] = useState(false);
  const [issued, setIssued] = useState(false);
  const addToast = useToastStore((state) => state.addToast);
  const queriesEnabled = Boolean(token && user?.role === "institution");
  const issuedCredentialsQuery = useQuery({
    queryKey: ["institution", user?.id, "issued-credentials"],
    queryFn: fetchIssuedCredentials,
    enabled: queriesEnabled,
  });
  const pendingDegreeRequestsQuery = useQuery({
    queryKey: ["institution", user?.id, "degree-requests", "pending"],
    queryFn: fetchPendingDegreeRequests,
    enabled: queriesEnabled,
    refetchOnMount: "always",
    staleTime: 0,
  });
  const updateDegreeRequestMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "approved" | "rejected";
    }) => updateDegreeRequestStatus(id, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["institution", user?.id, "degree-requests", "pending"],
      });
    },
  });

  const filteredCandidates = useMemo(
    () =>
      institutionMock.candidates.filter((candidate) => {
        const matchesQuery =
          `${candidate.id} ${candidate.name} ${candidate.type} ${candidate.status}`
            .toLowerCase()
            .includes(query.toLowerCase());
        const matchesFilter =
          candidateFilter === "All" || candidate.status === candidateFilter;

        return matchesQuery && matchesFilter;
      }),
    [candidateFilter, query],
  );

  function refreshTableState(next: () => void) {
    next();
    setTableLoading(true);
    window.setTimeout(() => setTableLoading(false), 450);
  }

  if (normalizedActiveSlug === "issue-credential") {
    return (
      <InstitutionIssueCredential
        issuedCredentials={issuedCredentialsQuery.data ?? []}
        onIssued={() =>
          queryClient.invalidateQueries({
            queryKey: ["institution", user?.id, "issued-credentials"],
          })
        }
      />
    );
  }

  if (normalizedActiveSlug === "pending-requests") {
    return (
      <InstitutionPendingDegreeRequests
        requests={pendingDegreeRequestsQuery.data ?? []}
        loading={pendingDegreeRequestsQuery.isLoading}
        error={
          pendingDegreeRequestsQuery.error
            ? getErrorMessage(pendingDegreeRequestsQuery.error)
            : null
        }
        reviewingId={
          updateDegreeRequestMutation.isPending
            ? updateDegreeRequestMutation.variables?.id
            : null
        }
        reviewError={
          updateDegreeRequestMutation.error
            ? getErrorMessage(updateDegreeRequestMutation.error)
            : null
        }
        onReview={(id, status) =>
          updateDegreeRequestMutation.mutate({ id, status })
        }
        onRefresh={() => pendingDegreeRequestsQuery.refetch()}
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
          Institution Credential Operations
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Formal issuer workspace for credential issuance, verification queue
          management, and reporting. All data on this screen is mock Day 2
          interface data.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {institutionMock.stats.map((stat, index) => {
          const icons = [FileCheck2, ShieldCheck, BadgeCheck, FileText];

          return (
            <InsightCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              detail={stat.detail}
              trend={stat.trend}
              icon={icons[index]}
              tone={index === 2 || index === 3 ? "gold" : "primary"}
            >
              <MiniBars values={stat.chart} />
            </InsightCard>
          );
        })}
      </section>

      <DashboardSection
        eyebrow="Issuance flow"
        title="Issue a Credential"
        description="A multi-step enterprise issuance workflow with review states, validation cues, and confirmation feedback."
      >
        <Card>
          <CardContent className="grid gap-6 p-6">
            <StepIndicator steps={issuanceSteps} currentStep={step} />

            <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                {step === 0 ? (
                  <div className="grid gap-4">
                    <div>
                      <label className="text-[13px] font-medium text-slate-600">
                        Candidate ID
                      </label>
                      <Input
                        className="mt-2"
                        placeholder="Search by ID, for example 1234"
                        defaultValue="1234"
                      />
                    </div>
                    <div className="rounded-2xl border border-primary/20 bg-white p-4">
                      <p className="text-sm font-semibold text-slate-950">
                        Dorji Sonam
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Candidate ID 1234 - verified NDI identity
                      </p>
                    </div>
                  </div>
                ) : null}

                {step === 1 ? (
                  <div className="grid gap-4">
                    <div>
                      <label className="text-[13px] font-medium text-slate-600">
                        Credential title
                      </label>
                      <Input
                        className="mt-2"
                        defaultValue="Bachelor of Computer Science"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-[13px] font-medium text-slate-600">
                          Credential type
                        </label>
                        <Input className="mt-2" defaultValue="Degree" />
                      </div>
                      <div>
                        <label className="text-[13px] font-medium text-slate-600">
                          Grade
                        </label>
                        <Input className="mt-2" defaultValue="A" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[13px] font-medium text-slate-600">
                        Description
                      </label>
                      <Textarea
                        className="mt-2"
                        defaultValue="Four-year undergraduate degree issued after academic review."
                      />
                    </div>
                  </div>
                ) : null}

                {step === 2 ? (
                  <div className="grid gap-4">
                    {[
                      ["Candidate", "Dorji Sonam - 1234"],
                      ["Credential", "Bachelor of Computer Science"],
                      ["Issuer", "Royal Thimphu College"],
                      ["Hash preview", "7B42F0AC - generated on issue"],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
                      >
                        <span className="text-sm text-slate-500">{label}</span>
                        <span className="text-right text-sm font-semibold text-slate-900">
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {step === 3 ? (
                  <div className="grid place-items-center gap-4 rounded-2xl border border-primary/20 bg-white p-8 text-center">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-primary text-white">
                      <Stamp className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-slate-950">
                        {issued
                          ? "Credential issued successfully"
                          : "Ready to issue credential"}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        {issued
                          ? "The mock credential is now visible in the issued registry state."
                          : "Final confirmation will anchor the credential hash and produce QR verification metadata."}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-950">
                  Issuer validation
                </p>
                <div className="mt-4 grid gap-3">
                  {[
                    "Candidate NDI matched",
                    "Institution approved",
                    "Credential schema selected",
                    "Hash preview ready",
                  ].map((item, index) => (
                    <div
                      key={item}
                      className="flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="text-slate-600">{item}</span>
                      <StatusBadge
                        status={index <= step ? "active" : "pending"}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    disabled={step === 0}
                    onClick={() =>
                      setStep((current) => Math.max(0, current - 1))
                    }
                  >
                    Back
                  </Button>
                  {step < issuanceSteps.length - 1 ? (
                    <Button
                      onClick={() =>
                        setStep((current) =>
                          Math.min(issuanceSteps.length - 1, current + 1),
                        )
                      }
                    >
                      Continue
                    </Button>
                  ) : (
                    <Button
                      onClick={() => {
                        setIssued(true);
                        addToast({
                          tone: "success",
                          title: "Credential Issued Successfully",
                          description: "A mock credential hash and QR verification record were generated.",
                        });
                      }}
                    >
                      <Stamp className="mr-2 h-4 w-4" aria-hidden="true" />
                      Issue Credential
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </DashboardSection>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <DashboardSection
          eyebrow="Candidate search"
          title="Credential Candidates"
          description="Search and filter candidates before issuing."
        >
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardDescription>
                  Mock candidate eligibility table.
                </CardDescription>
                <div className="relative w-full sm:w-72">
                  <Search
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    className="pl-9"
                    placeholder="Search candidates"
                    value={query}
                    onChange={(event) =>
                      refreshTableState(() => setQuery(event.target.value))
                    }
                  />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {candidateFilters.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() =>
                      refreshTableState(() => setCandidateFilter(filter))
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      candidateFilter === filter
                        ? "border-primary bg-primary text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {tableLoading ? (
                <TableSkeleton columns={4} rows={5} />
              ) : filteredCandidates.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Candidate ID</TableHead>
                      <TableHead>Credential type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCandidates.map((candidate) => (
                      <TableRow key={candidate.id}>
                        <TableCell>
                          <p className="font-medium text-slate-900">
                            {candidate.id}
                          </p>
                          <p className="text-[13px] text-slate-500">
                            {candidate.name}
                          </p>
                        </TableCell>
                        <TableCell>{candidate.type}</TableCell>
                        <TableCell>{candidate.status}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline">
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState
                  icon={Search}
                  title="No candidates found"
                  description="Adjust the search term or status filter to find eligible candidates for credential issuance."
                  actionLabel="Reset Filters"
                  onAction={() => {
                    setQuery("");
                    setCandidateFilter("All");
                  }}
                />
              )}
              <div className="mt-4 flex items-center justify-between text-[13px] text-slate-500">
                <span>Page 1 of 3</span>
                <span>Showing {filteredCandidates.length} candidates</span>
              </div>
            </CardContent>
          </Card>
        </DashboardSection>

        <DashboardSection eyebrow="Pending requests" title="Degree Requests">
          <InstitutionPendingDegreeRequests
            requests={pendingDegreeRequestsQuery.data ?? []}
            loading={pendingDegreeRequestsQuery.isLoading}
            error={
              pendingDegreeRequestsQuery.error
                ? getErrorMessage(pendingDegreeRequestsQuery.error)
                : null
            }
            reviewingId={
              updateDegreeRequestMutation.isPending
                ? updateDegreeRequestMutation.variables?.id
                : null
            }
            reviewError={
              updateDegreeRequestMutation.error
                ? getErrorMessage(updateDegreeRequestMutation.error)
                : null
            }
            compact
            onReview={(id, status) =>
              updateDegreeRequestMutation.mutate({ id, status })
            }
            onRefresh={() => pendingDegreeRequestsQuery.refetch()}
          />
        </DashboardSection>
      </section>

      <DashboardSection
        eyebrow="Reports"
        title="Credential Trends"
        description="Analytics placeholders for issuance growth, revocations, and verification activity."
        action={
          <Button
            variant="outline"
            onClick={() =>
              addToast({
                tone: "info",
                title: "Report Export Queued",
                description: "The mock analytics export is ready for backend wiring.",
              })
            }
          >
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            Export Report
          </Button>
        }
      >
        <Card>
          <CardContent className="grid gap-6 p-6 lg:grid-cols-3">
            {institutionMock.stats.slice(0, 3).map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-sm font-semibold text-slate-950">
                  {stat.label}
                </p>
                <MiniBars values={stat.chart} />
              </div>
            ))}
          </CardContent>
        </Card>
      </DashboardSection>
    </div>
  );
}

function InstitutionIssueCredential({
  issuedCredentials,
  onIssued,
}: {
  issuedCredentials: Credential[];
  onIssued: () => void;
}) {
  const [candidateNdiId, setCandidateNdiId] = useState("NDI-CAND-001");
  const [candidate, setCandidate] =
    useState<Pick<User, "id" | "ndiId" | "name" | "role" | "status"> | null>(
      null,
    );
  const [issuedCredential, setIssuedCredential] = useState<Credential | null>(
    null,
  );
  const [form, setForm] = useState<IssueCredentialInput>({
    candidateNdiId: "NDI-CAND-001",
    title: "Bachelor of Computer Science",
    credentialType: "degree",
    courseName: "Computer Science",
    gpa: "3.7",
    cgpa: "3.7",
    grade: "A",
    description: "Completed undergraduate degree",
    issuedAt: new Date().toISOString(),
    expiresAt: null,
  });
  const candidateSearch = useMutation({
    mutationFn: searchCandidateByNdiId,
    onSuccess: (result) => {
      setCandidate(result);
      setForm((current) => ({ ...current, candidateNdiId: result.ndiId }));
    },
  });
  const issueCredentialMutation = useMutation({
    mutationFn: issueCredential,
    onSuccess: (result) => {
      setIssuedCredential(result);
      onIssued();
    },
  });

  function updateForm<K extends keyof IssueCredentialInput>(
    key: K,
    value: IssueCredentialInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="grid gap-6">
      <DashboardSection
        eyebrow="Credential issuance"
        title="Issue Credential"
        description="Search a candidate by NDI ID, submit credential details, and generate a mock blockchain hash with verification URL."
      >
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Candidate Search</CardTitle>
              <CardDescription>
                Institution and admin users can search candidates by NDI ID.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Candidate NDI ID
                </label>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={candidateNdiId}
                    onChange={(event) => setCandidateNdiId(event.target.value)}
                    placeholder="NDI-CAND-001"
                  />
                  <Button
                    type="button"
                    disabled={candidateSearch.isPending}
                    onClick={() => candidateSearch.mutate(candidateNdiId)}
                  >
                    <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                    Search
                  </Button>
                </div>
              </div>
              {candidateSearch.error ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {getErrorMessage(candidateSearch.error)}
                </p>
              ) : null}
              {candidate ? (
                <div className="rounded-2xl border border-primary/20 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-950">{candidate.name}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {candidate.ndiId} - verified candidate
                  </p>
                  <StatusBadge status={candidate.status} />
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Credential Details</CardTitle>
              <CardDescription>
                Issue a demo credential with hash and public verification URL.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  issueCredentialMutation.mutate({
                    ...form,
                    candidateNdiId: candidate?.ndiId ?? candidateNdiId,
                  });
                }}
              >
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Credential title
                  </label>
                  <Input
                    className="mt-2"
                    value={form.title}
                    onChange={(event) => updateForm("title", event.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-[13px] font-medium text-slate-600">
                      Type
                    </label>
                    <Input
                      className="mt-2"
                      value={form.credentialType}
                      onChange={(event) =>
                        updateForm("credentialType", event.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label className="text-[13px] font-medium text-slate-600">
                      GPA
                    </label>
                    <Input
                      className="mt-2"
                      value={form.gpa}
                      onChange={(event) => updateForm("gpa", event.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[13px] font-medium text-slate-600">
                      Grade
                    </label>
                    <Input
                      className="mt-2"
                      value={form.grade}
                      onChange={(event) => updateForm("grade", event.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Course
                  </label>
                  <Input
                    className="mt-2"
                    value={form.courseName}
                    onChange={(event) => updateForm("courseName", event.target.value)}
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
                {issueCredentialMutation.error ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {getErrorMessage(issueCredentialMutation.error)}
                  </p>
                ) : null}
                <Button type="submit" disabled={issueCredentialMutation.isPending}>
                  <Stamp className="mr-2 h-4 w-4" aria-hidden="true" />
                  {issueCredentialMutation.isPending
                    ? "Issuing..."
                    : "Issue Credential"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </DashboardSection>

      {issuedCredential ? (
        <DashboardSection eyebrow="Issued" title="Credential Issued">
          <Card>
            <CardContent className="grid gap-3 p-6">
              <p className="text-lg font-semibold text-slate-950">
                {issuedCredential.title}
              </p>
              <p className="text-sm text-slate-600">
                Candidate: {issuedCredential.candidateName ?? candidate?.name}
              </p>
              <p className="break-all font-mono text-[12px] text-slate-500">
                Hash: {issuedCredential.hash}
              </p>
              <a
                href={issuedCredential.verificationUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-primary hover:underline"
              >
                {issuedCredential.verificationUrl}
              </a>
            </CardContent>
          </Card>
        </DashboardSection>
      ) : null}

      <DashboardSection eyebrow="Issued registry" title="Issued Credentials">
        <div className="grid gap-3">
          {issuedCredentials.length > 0 ? (
            issuedCredentials.slice(0, 6).map((credential) => (
              <Card key={credential.id}>
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">
                      {credential.title}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {credential.candidateName ?? "Candidate"} -{" "}
                      {credential.credentialType}
                    </p>
                  </div>
                  <StatusBadge status={credential.status} />
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState
              icon={FileCheck2}
              title="No issued credentials"
              description="Issued credentials will appear here after submission."
            />
          )}
        </div>
      </DashboardSection>
    </div>
  );
}

type InstitutionPendingDegreeRequestsProps = {
  requests: DegreeRequest[];
  loading: boolean;
  error: string | null;
  reviewingId: string | null | undefined;
  reviewError: string | null;
  compact?: boolean;
  onReview: (id: string, status: "approved" | "rejected") => void;
  onRefresh: () => void;
};

function InstitutionPendingDegreeRequests({
  requests,
  loading,
  error,
  reviewingId,
  reviewError,
  compact = false,
  onReview,
  onRefresh,
}: InstitutionPendingDegreeRequestsProps) {
  const content = (
    <Card>
      <CardContent className="p-6">
        {reviewError ? (
          <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {reviewError}
          </p>
        ) : null}
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : loading ? (
          <TableSkeleton columns={compact ? 3 : 5} rows={4} />
        ) : requests.length > 0 ? (
          compact ? (
            <div className="grid gap-3">
              {requests.slice(0, 4).map((request) => (
                <div
                  key={request.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-950">
                        {request.targetCredentialTitle}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {request.candidateName ?? "Candidate"} -{" "}
                        {request.candidateNdiId ?? "NDI pending"}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>
                  <p className="mt-3 text-sm text-slate-600">
                    {request.requestType === "degree"
                      ? "Degree request"
                      : "Degree conversion"}{" "}
                    for {request.programName}
                  </p>
                  {request.convertedPercentage != null ? (
                    <p className="mt-2 text-[13px] font-medium text-primary">
                      {formatGradeCountry(request.gradingCountry) ??
                        "Foreign"}{" "}
                      {formatGradeScale(request.gradingScale) ??
                        "grading scale"}{" "}
                      converted to {request.convertedPercentage.toFixed(2)}%
                    </p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={reviewingId === request.id}
                      onClick={() => onReview(request.id, "approved")}
                    >
                      {reviewingId === request.id ? "Reviewing..." : "Approve"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={reviewingId === request.id}
                      onClick={() => onReview(request.id, "rejected")}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Request</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {request.candidateName ?? "Candidate"}
                      </p>
                      <p className="text-[13px] text-slate-500">
                        {request.candidateNdiId ?? "NDI ID unavailable"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {request.targetCredentialTitle}
                      </p>
                      <p className="text-[13px] text-slate-500">
                        {request.requestType === "degree"
                          ? "Degree request"
                          : "Degree conversion"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p>{request.programName}</p>
                      {request.sourceDegreeTitle ? (
                        <p className="text-[13px] text-slate-500">
                          {request.sourceDegreeTitle}
                        </p>
                      ) : null}
                      {request.convertedPercentage != null ? (
                        <p className="mt-1 text-[13px] font-medium text-primary">
                          {formatGradeCountry(request.gradingCountry) ??
                            "Foreign"}{" "}
                          {formatGradeScale(request.gradingScale) ??
                            "grading scale"}{" "}
                          {request.gradeValue ? `(${request.gradeValue})` : ""}
                          {" -> "}
                          {request.convertedPercentage.toFixed(2)}%
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {new Date(request.requestedAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={reviewingId === request.id}
                          onClick={() => onReview(request.id, "approved")}
                        >
                          {reviewingId === request.id
                            ? "Reviewing..."
                            : "Approve"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reviewingId === request.id}
                          onClick={() => onReview(request.id, "rejected")}
                        >
                          Reject
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : (
          <EmptyState
            icon={FileCheck2}
            title="No pending degree requests"
            description="Candidate degree and degree conversion requests will appear here for issuer review."
          />
        )}
      </CardContent>
    </Card>
  );

  if (compact) {
    return content;
  }

  return (
    <DashboardSection
      eyebrow="Verification queue"
      title="Pending Degree Requests"
      description="Approve or reject candidate requests before the Academic Certificate NDI issuing flow begins."
      action={
        <Button type="button" variant="outline" onClick={onRefresh}>
          Refresh Requests
        </Button>
      }
    >
      {content}
    </DashboardSection>
  );
}
