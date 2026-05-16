"use client";

import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Eye,
  FileCheck2,
  LockKeyhole,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getNavItem } from "@/constants/navigation";
import {
  DashboardSection,
  InsightCard,
  MiniBars,
} from "@/features/dashboard/components/dashboard-section";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { getErrorMessage } from "@/services/api-client";
import {
  approveAdminInstitution,
  fetchAdminInstitutions,
  fetchAdminUsers,
  fetchAdminVerificationLogs,
  fetchIssuedCredentials,
  fetchJobs,
  rejectAdminInstitution,
  updateAdminUserStatus,
} from "@/services/phase2-service";
import { useToastStore } from "@/store/toast-store";
import type { Credential, Institution, User, VerificationLog } from "@/types";

const analyticsIcons = [Users, Building2, FileCheck2, ShieldAlert, BarChart3];

function countBy<T extends string>(items: T[]) {
  return items.reduce<Record<string, number>>((counts, item) => {
    counts[item] = (counts[item] ?? 0) + 1;
    return counts;
  }, {});
}

function recentBars(total: number) {
  const base = Math.max(total, 1);
  return [0.25, 0.4, 0.55, 0.7, 0.85, 1].map((ratio) =>
    Math.max(1, Math.round(base * ratio)),
  );
}

function formatUserRole(user: User) {
  return user.role.charAt(0).toUpperCase() + user.role.slice(1);
}

function formatInstitutionDate(institution: Institution) {
  return new Date(institution.createdAt).toLocaleString();
}

function formatLogAction(log: VerificationLog) {
  return log.credentialId
    ? `Credential verification ${log.result.replace("_", " ")}`
    : `Hash verification ${log.result.replace("_", " ")}`;
}

export function AdminDashboard() {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("admin", activeSlug);
  const queryClient = useQueryClient();
  const addToast = useToastStore((state) => state.addToast);
  const usersQuery = useQuery({
    queryKey: ["admin", "users"],
    queryFn: fetchAdminUsers,
  });
  const institutionsQuery = useQuery({
    queryKey: ["admin", "institutions"],
    queryFn: fetchAdminInstitutions,
  });
  const credentialsQuery = useQuery({
    queryKey: ["admin", "credentials"],
    queryFn: fetchIssuedCredentials,
  });
  const jobsQuery = useQuery({
    queryKey: ["admin", "jobs"],
    queryFn: fetchJobs,
  });
  const logsQuery = useQuery({
    queryKey: ["admin", "verification-logs"],
    queryFn: fetchAdminVerificationLogs,
  });
  const institutionDecisionMutation = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: "approved" | "rejected";
    }) =>
      decision === "approved"
        ? approveAdminInstitution(id)
        : rejectAdminInstitution(id),
    onSuccess: async (institution) => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "institutions"],
      });
      addToast({
        tone: institution.status === "approved" ? "success" : "info",
        title:
          institution.status === "approved"
            ? "Institution Approved"
            : "Institution Rejected",
        description: `${institution.name} is now ${institution.status}.`,
      });
    },
    onError: (error) => {
      addToast({
        tone: "error",
        title: "Institution Review Failed",
        description: getErrorMessage(error),
      });
    },
  });
  const userStatusMutation = useMutation({
    mutationFn: updateAdminUserStatus,
    onSuccess: async (user) => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      addToast({
        tone: "success",
        title: "User Updated",
        description: `${user.name} is now ${user.status}.`,
      });
    },
    onError: (error) => {
      addToast({
        tone: "error",
        title: "User Update Failed",
        description: getErrorMessage(error),
      });
    },
  });

  const users = usersQuery.data ?? [];
  const institutions = institutionsQuery.data ?? [];
  const credentials = credentialsQuery.data ?? [];
  const jobs = jobsQuery.data ?? [];
  const logs = logsQuery.data ?? [];
  const pendingInstitutions = institutions.filter(
    (institution) => institution.status === "pending",
  );
  const usersByRole = countBy(users.map((user) => user.role));
  const invalidVerifications = logs.filter((log) => log.result !== "valid");
  const analytics = [
    {
      label: "Users",
      value: String(users.length),
      detail: `${usersByRole.candidate ?? 0} candidates`,
      chart: recentBars(users.length),
    },
    {
      label: "Institutions",
      value: String(institutions.length),
      detail: `${pendingInstitutions.length} pending review`,
      chart: recentBars(institutions.length),
    },
    {
      label: "Credentials",
      value: String(credentials.length),
      detail: "Issued records",
      chart: recentBars(credentials.length),
    },
    {
      label: "Verification issues",
      value: String(invalidVerifications.length),
      detail: "Non-valid checks",
      chart: recentBars(invalidVerifications.length),
    },
    {
      label: "Jobs",
      value: String(jobs.length),
      detail: "Employer postings",
      chart: recentBars(jobs.length),
    },
  ];
  const loading =
    usersQuery.isLoading ||
    institutionsQuery.isLoading ||
    credentialsQuery.isLoading ||
    jobsQuery.isLoading ||
    logsQuery.isLoading;
  const firstError =
    usersQuery.error ??
    institutionsQuery.error ??
    credentialsQuery.error ??
    jobsQuery.error ??
    logsQuery.error;

  if (activeSlug === "institutions") {
    return (
      <AdminInstitutionsSection
        institutions={institutions}
        loading={institutionsQuery.isLoading}
        error={
          institutionsQuery.error
            ? getErrorMessage(institutionsQuery.error)
            : null
        }
        reviewingId={
          institutionDecisionMutation.isPending
            ? institutionDecisionMutation.variables?.id
            : null
        }
        onReview={(id, decision) =>
          institutionDecisionMutation.mutate({ id, decision })
        }
      />
    );
  }

  if (activeSlug === "credentials") {
    return (
      <AdminCredentialsSection
        credentials={credentials}
        loading={credentialsQuery.isLoading}
        error={
          credentialsQuery.error ? getErrorMessage(credentialsQuery.error) : null
        }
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
          Platform Operations Center
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Enterprise administration view backed by live users, institutions,
          credentials, jobs, and verification logs.
        </p>
      </section>

      {firstError ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {getErrorMessage(firstError)}
        </p>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {analytics.map((metric, index) => (
          <InsightCard
            key={metric.label}
            label={metric.label}
            value={loading ? "..." : metric.value}
            detail={metric.detail}
            icon={analyticsIcons[index]}
            tone={index === 3 ? "gold" : "primary"}
          >
            <MiniBars values={metric.chart} />
          </InsightCard>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <DashboardSection
          eyebrow="Institutions"
          title="Approval Queue"
          description="Review institution onboarding requests using backend institution status."
        >
          <div className="grid gap-4">
            {pendingInstitutions.length > 0 ? (
              pendingInstitutions.map((institution) => {
                const isReviewing =
                  institutionDecisionMutation.isPending &&
                  institutionDecisionMutation.variables?.id === institution.id;

                return (
                  <Card
                    key={institution.id}
                    className="transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <CardContent className="p-6">
                      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-primary">
                            <Building2 className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="text-lg font-semibold text-slate-950">
                              {institution.name}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              NDI ID: {institution.ndiId}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <StatusBadge status={institution.status} />
                              <Badge variant="outline">
                                Submitted {formatInstitutionDate(institution)}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <Button size="sm" variant="outline">
                            <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
                            Review
                          </Button>
                          <Button
                            size="sm"
                            disabled={isReviewing}
                            onClick={() =>
                              institutionDecisionMutation.mutate({
                                id: institution.id,
                                decision: "approved",
                              })
                            }
                          >
                            <CheckCircle2
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isReviewing}
                            onClick={() =>
                              institutionDecisionMutation.mutate({
                                id: institution.id,
                                decision: "rejected",
                              })
                            }
                          >
                            <XCircle
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={Building2}
                title="No pending institutions"
                description="Institution onboarding requests will appear here."
              />
            )}
          </div>
        </DashboardSection>

        <DashboardSection
          eyebrow="Security"
          title="Monitoring"
          description="Risk indicators derived from verification logs and user status."
        >
          <Card>
            <CardContent className="grid gap-4 p-6">
              {[
                {
                  level: invalidVerifications.length > 0 ? "high" : "low",
                  title: "Verification exceptions",
                  detail: `${invalidVerifications.length} non-valid verification result${invalidVerifications.length === 1 ? "" : "s"}`,
                },
                {
                  level: pendingInstitutions.length > 0 ? "medium" : "low",
                  title: "Pending issuers",
                  detail: `${pendingInstitutions.length} institution review${pendingInstitutions.length === 1 ? "" : "s"} waiting`,
                },
                {
                  level: users.some((user) => user.status === "disabled")
                    ? "medium"
                    : "low",
                  title: "Disabled accounts",
                  detail: `${users.filter((user) => user.status === "disabled").length} disabled user account${users.filter((user) => user.status === "disabled").length === 1 ? "" : "s"}`,
                },
              ].map((alert) => (
                <div
                  key={alert.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-slate-700"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{alert.title}</p>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold uppercase">
                          {alert.level}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6">{alert.detail}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </DashboardSection>
      </section>

      <DashboardSection
        eyebrow="Users"
        title="Role and Access Control"
        description="Manage live user status for platform access."
      >
        <Card>
          <CardContent>
            {users.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.slice(0, 8).map((user) => {
                    const nextStatus =
                      user.status === "active" ? "disabled" : "active";
                    const isUpdating =
                      userStatusMutation.isPending &&
                      userStatusMutation.variables?.id === user.id;

                    return (
                      <TableRow key={user.id}>
                        <TableCell>
                          <p className="font-medium text-slate-900">
                            {user.name}
                          </p>
                          <p className="text-[13px] text-slate-500">
                            {user.ndiId}
                          </p>
                        </TableCell>
                        <TableCell>{formatUserRole(user)}</TableCell>
                        <TableCell>
                          <StatusBadge status={user.status} />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isUpdating}
                            onClick={() =>
                              userStatusMutation.mutate({
                                id: user.id,
                                status: nextStatus,
                              })
                            }
                          >
                            {isUpdating
                              ? "Updating..."
                              : nextStatus === "active"
                                ? "Enable"
                                : "Disable"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                icon={Users}
                title="No users found"
                description="Users will appear after authentication records exist."
              />
            )}
          </CardContent>
        </Card>
      </DashboardSection>

      <DashboardSection
        eyebrow="Credentials"
        title="Credential Oversight"
        description="Issued credential records across approved institutions."
      >
        <Card>
          <CardContent>
            {credentials.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Credential</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Issuer</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {credentials.slice(0, 8).map((credential) => (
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
                        {credential.candidateName ?? credential.candidateId}
                      </TableCell>
                      <TableCell>
                        {credential.institutionName ?? credential.institutionId}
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
                title="No credentials issued"
                description="Issued credentials will appear here."
              />
            )}
          </CardContent>
        </Card>
      </DashboardSection>

      <DashboardSection
        eyebrow="Audit"
        title="Operational Activity"
        description="Public verification logs recorded by the backend."
        action={
          <Button
            variant="outline"
            onClick={() =>
              addToast({
                tone: "info",
                title: "Security Export Ready",
                description: "Verification logs are ready for export.",
              })
            }
          >
            <LockKeyhole className="mr-2 h-4 w-4" aria-hidden="true" />
            Security Export
          </Button>
        }
      >
        <Card>
          <CardHeader>
            <CardTitle>Audit Logs</CardTitle>
            <CardDescription>
              Verification attempts with result, time, and request metadata.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {logs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>Hash</TableHead>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.slice(0, 10).map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium text-slate-900">
                        {formatLogAction(log)}
                      </TableCell>
                      <TableCell className="max-w-48 truncate font-mono text-[12px] text-slate-500">
                        {log.hash ?? "Credential ID check"}
                      </TableCell>
                      <TableCell>
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={log.result} />
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-slate-500">
                        {log.ipAddress ?? "Unavailable"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                icon={LockKeyhole}
                title="No audit logs yet"
                description="Credential verification events will appear here when activity is recorded."
              />
            )}
          </CardContent>
        </Card>
      </DashboardSection>
    </div>
  );
}

function AdminInstitutionsSection({
  institutions,
  loading,
  error,
  reviewingId,
  onReview,
}: {
  institutions: Institution[];
  loading: boolean;
  error: string | null;
  reviewingId: string | null | undefined;
  onReview: (id: string, decision: "approved" | "rejected") => void;
}) {
  return (
    <DashboardSection
      eyebrow="Institutions"
      title="Institution Management"
      description="Review issuer and employer-backed institution records seeded for the demo workflow."
    >
      <Card>
        <CardContent className="p-6">
          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : loading ? (
            <p className="text-sm text-slate-500">Loading institutions...</p>
          ) : institutions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Institution</TableHead>
                  <TableHead>NDI ID</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {institutions.map((institution) => {
                  const isReviewing = reviewingId === institution.id;

                  return (
                    <TableRow key={institution.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">
                          {institution.name}
                        </p>
                        <p className="text-[13px] text-slate-500">
                          {institution.userId
                            ? "Linked user account"
                            : "Seeded organization"}
                        </p>
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-slate-500">
                        {institution.ndiId}
                      </TableCell>
                      <TableCell>{formatInstitutionDate(institution)}</TableCell>
                      <TableCell>
                        <StatusBadge status={institution.status} />
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            disabled={
                              isReviewing || institution.status === "approved"
                            }
                            onClick={() => onReview(institution.id, "approved")}
                          >
                            <CheckCircle2
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={
                              isReviewing || institution.status === "rejected"
                            }
                            onClick={() => onReview(institution.id, "rejected")}
                          >
                            <XCircle
                              className="mr-2 h-4 w-4"
                              aria-hidden="true"
                            />
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={Building2}
              title="No institutions found"
              description="Seeded issuer and employer institution records will appear here."
            />
          )}
        </CardContent>
      </Card>
    </DashboardSection>
  );
}

function AdminCredentialsSection({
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
      eyebrow="Credentials"
      title="Credential Oversight"
      description="Monitor Academic Certificate and Employment Record credentials across issuers and employers."
    >
      <Card>
        <CardContent className="p-6">
          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : loading ? (
            <p className="text-sm text-slate-500">Loading credentials...</p>
          ) : credentials.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Credential</TableHead>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Issuer</TableHead>
                  <TableHead>Schema</TableHead>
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
                        GPA {credential.gpa ?? "not provided"} -{" "}
                        {credential.credentialType}
                      </p>
                    </TableCell>
                    <TableCell>
                      {credential.candidateName ?? credential.candidateId}
                    </TableCell>
                    <TableCell>
                      {credential.institutionName ?? credential.institutionId}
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
                      {credential.schemaAttributes?.length ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {credential.schemaAttributes.slice(0, 4).map((attribute) => (
                            <Badge key={attribute} variant="outline">
                              {attribute}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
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
              title="No credentials issued"
              description="Academic Certificate and Employment Record credentials will appear here after seeding or issuance."
            />
          )}
        </CardContent>
      </Card>
    </DashboardSection>
  );
}
