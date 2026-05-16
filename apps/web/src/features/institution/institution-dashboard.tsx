"use client";

import {
  BadgeCheck,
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
} from "@/features/dashboard/components/dashboard-section";
import { DashboardSettingsPage } from "@/features/dashboard/components/settings-page";
import { useAuthStore } from "@/features/auth/store";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { getErrorMessage } from "@/services/api-client";
import {
  formatGradeCountry,
  formatGradeScale,
} from "@/utils/grade-conversion";
import {
  fetchCandidateDirectory,
  fetchIssuedCredentials,
  fetchPendingDegreeRequests,
  issueCredential,
  updateDegreeRequestStatus,
  type IssueCredentialInput,
} from "@/services/phase2-service";
import type { Credential, DegreeRequest, User } from "@/types";

const candidateFilters = ["All", "active", "disabled"] as const;

function recentBars(total: number) {
  const base = Math.max(total, 1);
  return [0.25, 0.4, 0.55, 0.7, 0.85, 1].map((ratio) =>
    Math.max(1, Math.round(base * ratio)),
  );
}

export function InstitutionDashboard() {
  const activeSlug = useDashboardSection();
  const normalizedActiveSlug =
    activeSlug === "verification-queue" ? "pending-requests" : activeSlug;
  const navItem = getNavItem("institution", normalizedActiveSlug);
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const [query, setQuery] = useState("");
  const [candidateFilter, setCandidateFilter] =
    useState<(typeof candidateFilters)[number]>("All");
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
  const candidateDirectoryQuery = useQuery({
    queryKey: ["institution", user?.id, "candidate-directory", query],
    queryFn: () => fetchCandidateDirectory(query),
    enabled: queriesEnabled,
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

  const issuedCredentials = issuedCredentialsQuery.data ?? [];
  const pendingDegreeRequests = pendingDegreeRequestsQuery.data ?? [];
  const filteredCandidates = useMemo(
    () =>
      (candidateDirectoryQuery.data ?? []).filter(
        (candidate) =>
          candidateFilter === "All" || candidate.status === candidateFilter,
      ),
    [candidateDirectoryQuery.data, candidateFilter],
  );
  const uniqueCredentialedCandidates = new Set(
    issuedCredentials.map((credential) => credential.candidateId),
  );
  const dashboardStats = [
    {
      label: "Issued credentials",
      value: String(issuedCredentials.length),
      detail: "Live credential records",
      chart: recentBars(issuedCredentials.length),
    },
    {
      label: "Active credentials",
      value: String(
        issuedCredentials.filter((credential) => credential.status === "active")
          .length,
      ),
      detail: "Currently valid portfolio items",
      chart: recentBars(
        issuedCredentials.filter((credential) => credential.status === "active")
          .length,
      ),
    },
    {
      label: "Pending requests",
      value: String(pendingDegreeRequests.length),
      detail: "Awaiting institution review",
      chart: recentBars(pendingDegreeRequests.length),
    },
    {
      label: "Candidates",
      value: String(uniqueCredentialedCandidates.size),
      detail: "Credentialed by this issuer",
      chart: recentBars(uniqueCredentialedCandidates.size),
    },
  ];

  if (normalizedActiveSlug === "settings") {
    return <DashboardSettingsPage />;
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

  if (normalizedActiveSlug === "credentials") {
    return (
      <InstitutionCredentialsSection
        credentials={issuedCredentialsQuery.data ?? []}
        loading={issuedCredentialsQuery.isLoading}
        error={
          issuedCredentialsQuery.error
            ? getErrorMessage(issuedCredentialsQuery.error)
            : null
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
          Formal issuer workspace for credential issuance, degree-request
          review, candidate lookup, and live credential reporting.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((stat, index) => {
          const icons = [FileCheck2, ShieldCheck, BadgeCheck, FileText];

          return (
            <InsightCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              detail={stat.detail}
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
        description="Use the connected issuer form to search candidates and create verifiable credentials."
      >
        <Card>
          <CardContent className="grid gap-5 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-lg font-semibold text-slate-950">
                Connected credential issuance
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Search a candidate by name, submit credential details, and
                generate the verification hash and QR URL through the backend.
              </p>
            </div>
            <Button
              onClick={() => {
                window.location.href = "/institution?section=issue-credential";
              }}
            >
              <Stamp className="mr-2 h-4 w-4" aria-hidden="true" />
              Open Issuer Form
            </Button>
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
                  Live candidate directory available to issuers.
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
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {candidateFilters.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setCandidateFilter(filter)}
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
              {candidateDirectoryQuery.isLoading ? (
                <TableSkeleton columns={4} rows={5} />
              ) : candidateDirectoryQuery.error ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {getErrorMessage(candidateDirectoryQuery.error)}
                </p>
              ) : filteredCandidates.length > 0 ? (
                <Table>
                  <TableHeader>
                      <TableRow>
                        <TableHead>Candidate ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCandidates.map((candidate) => (
                      <TableRow key={candidate.id}>
                        <TableCell>
                          <p className="font-medium text-slate-900">
                            {candidate.ndiId}
                          </p>
                          <p className="text-[13px] text-slate-500">
                            {candidate.id}
                          </p>
                        </TableCell>
                        <TableCell>{candidate.name}</TableCell>
                        <TableCell>
                          <StatusBadge status={candidate.status} />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              window.location.href =
                                "/institution?section=issue-credential";
                            }}
                          >
                            Issue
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
                <span>Directory search</span>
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
  const [candidateQuery, setCandidateQuery] = useState("");
  const [candidateResults, setCandidateResults] = useState<
    Array<Pick<User, "id" | "ndiId" | "name" | "role" | "status">>
  >([]);
  const [candidateSearchAttempted, setCandidateSearchAttempted] =
    useState(false);
  const [candidate, setCandidate] =
    useState<Pick<User, "id" | "ndiId" | "name" | "role" | "status"> | null>(
      null,
    );
  const [issuedCredential, setIssuedCredential] = useState<Credential | null>(
    null,
  );
  const [form, setForm] = useState<IssueCredentialInput>({
    candidateNdiId: "",
    title: "",
    credentialType: "Academic Certificate",
    courseName: "",
    gpa: "",
    cgpa: "",
    grade: "",
    description: "",
    issuedAt: new Date().toISOString(),
    expiresAt: null,
  });
  const candidateSearch = useMutation({
    mutationFn: fetchCandidateDirectory,
    onSuccess: (results) => {
      setCandidateResults(results);

      if (results.length === 1) {
        selectCandidate(results[0]);
        return;
      }

      setCandidate(null);
      setForm((current) => ({ ...current, candidateNdiId: "" }));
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

  function selectCandidate(
    selectedCandidate: Pick<User, "id" | "ndiId" | "name" | "role" | "status">,
  ) {
    setCandidate(selectedCandidate);
    setForm((current) => ({
      ...current,
      candidateNdiId: selectedCandidate.ndiId,
    }));
  }

  function runCandidateSearch() {
    setCandidateSearchAttempted(true);
    candidateSearch.mutate(candidateQuery.trim());
  }

  function handleCandidateQueryChange(value: string) {
    setCandidateQuery(value);

    if (!value.trim()) {
      setCandidateSearchAttempted(false);
      setCandidateResults([]);
      setCandidate(null);
      setForm((current) => ({ ...current, candidateNdiId: "" }));
    }
  }

  return (
    <div className="grid gap-6">
      <DashboardSection
        eyebrow="Credential issuance"
        title="Issue Credential"
        description="Search a candidate by name, submit credential details, and generate a verification hash with public verification URL."
      >
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Candidate Search</CardTitle>
              <CardDescription>
                Search by candidate name, then select the candidate before issuing.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Candidate name or NDI ID
                </label>
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    runCandidateSearch();
                  }}
                >
                  <Input
                    value={candidateQuery}
                    onChange={(event) =>
                      handleCandidateQueryChange(event.target.value)
                    }
                    placeholder="Search by name or NDI ID"
                  />
                  <Button
                    type="submit"
                    disabled={candidateSearch.isPending}
                  >
                    <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                    {candidateSearch.isPending ? "Searching..." : "Search"}
                  </Button>
                </form>
              </div>
              {candidateSearch.error ? (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {getErrorMessage(candidateSearch.error)}
                </p>
              ) : null}
              {candidateResults.length > 0 ? (
                <div className="grid gap-2">
                  {candidateResults.map((result) => {
                    const selected = candidate?.id === result.id;

                    return (
                      <button
                        key={result.id}
                        type="button"
                        onClick={() => selectCandidate(result)}
                        className={`rounded-2xl border p-4 text-left transition ${
                          selected
                            ? "border-primary bg-primary/5"
                            : "border-slate-200 bg-white hover:border-primary/40"
                        }`}
                      >
                        <p className="font-semibold text-slate-950">
                          {result.name}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {result.ndiId}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : candidateSearchAttempted && !candidateSearch.isPending ? (
                <EmptyState
                  icon={Search}
                  title="No candidates found"
                  description="Check the spelling, try another NDI ID, or ask the candidate to complete account setup first."
                />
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
                Issue an Academic Certificate with hash and public verification URL.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!candidate) {
                    return;
                  }
                  issueCredentialMutation.mutate({
                    ...form,
                    candidateNdiId: candidate.ndiId,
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
                    placeholder="Credential title"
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
                      Percentage
                    </label>
                    <Input
                      className="mt-2"
                      value={form.gpa}
                      placeholder="0-100"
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
                      placeholder="Grade"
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
                    placeholder="Course or program"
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
                    placeholder="Credential description"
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
                <Button
                  type="submit"
                  disabled={!candidate || issueCredentialMutation.isPending}
                >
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

function InstitutionCredentialsSection({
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
      eyebrow="Issued registry"
      title="Credentials"
      description="Issued Academic Certificate and Employment Record credentials from the connected backend."
    >
      <Card>
        <CardContent className="p-6">
          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : loading ? (
            <TableSkeleton columns={5} rows={5} />
          ) : credentials.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Credential</TableHead>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Schema</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {credentials.map((credential) => (
                  <TableRow key={credential.id}>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {credential.title}
                      </p>
                      <p className="text-[13px] text-slate-500">
                        {credential.credentialType}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p>{credential.candidateName ?? "Candidate"}</p>
                      <p className="text-[13px] text-slate-500">
                        {credential.courseName ?? "No course specified"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {credential.schemaName ?? "Custom schema"}
                      </p>
                      {credential.schemaId ? (
                        <p className="max-w-72 truncate font-mono text-[12px] text-slate-500">
                          {credential.schemaId}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {new Date(credential.issuedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={credential.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={FileCheck2}
              title="No issued credentials"
              description="Issued credentials will appear here after Academic Certificate or Employment Record records are created."
            />
          )}
        </CardContent>
      </Card>
    </DashboardSection>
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
