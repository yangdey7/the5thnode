"use client";

import { useQuery } from "@tanstack/react-query";
import { BellRing, BriefcaseBusiness, Users } from "lucide-react";

import { MetricCard } from "@/components/cards/metric-card";
import { DashboardError, DashboardLoading } from "@/components/dashboard/api-state";
import { EmptyTable } from "@/components/tables/empty-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getNavItem } from "@/constants/navigation";
import { useAuthStore } from "@/features/auth/store";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { formatDate, formatPercent } from "@/lib/format";
import { getErrorMessage } from "@/services/api-client";
import { fetchEmployerDashboard } from "@/services/dashboard-service";

export function EmployerDashboard() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("employer", activeSlug);
  const { data, error, isLoading } = useQuery({
    queryKey: ["employer-dashboard", token, user?.id],
    queryFn: () => fetchEmployerDashboard(token ?? "", user?.id ?? ""),
    enabled: Boolean(token && user?.id)
  });

  if (isLoading || !token) {
    return <DashboardLoading />;
  }

  if (error || !data) {
    return <DashboardError message={getErrorMessage(error)} />;
  }

  const pendingConsent = data.consentRequests.filter((request) => request.status === "pending").length;

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge variant="outline" className="bg-white text-primary">
          Employer API workspace
        </Badge>
        <h2 className="mt-4">{navItem.label}</h2>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-slate-500">
          Employer dashboards now read live jobs, applications, consent requests, and AI candidate matches from the API.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Job posts" value={String(data.jobs.length)} detail="Fetched from GET /api/jobs" icon={BriefcaseBusiness} />
        <MetricCard label="Applications" value={String(data.applications.length)} detail="Role-filtered application records" icon={Users} />
        <MetricCard
          label="Pending consent"
          value={String(pendingConsent)}
          detail={`${data.consentRequests.length} total access requests`}
          icon={BellRing}
          tone="gold"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Open Jobs</CardTitle>
            <CardDescription>Backend job posts ready for AI matching and applications.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.jobs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Required skills</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.jobs.slice(0, 6).map((job) => (
                    <TableRow key={job.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">{job.title}</p>
                        <p className="text-[13px] text-slate-500">{job.location ?? "Remote or Bhutan"}</p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={job.status} />
                      </TableCell>
                      <TableCell>{job.requiredSkills.slice(0, 3).join(", ") || "Not specified"}</TableCell>
                      <TableCell>{formatDate(job.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyTable
                title="No job posts"
                description="Create or seed employer jobs in the backend to populate this table."
                columns={["Role", "Status", "Required skills", "Created"]}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Candidate Matches</CardTitle>
            <CardDescription>Fetched from GET /api/matching/jobs/:jobId/candidates for the newest job.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topMatches.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Match</TableHead>
                    <TableHead>Consent</TableHead>
                    <TableHead>Verified</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.topMatches.slice(0, 6).map((candidate) => (
                    <TableRow key={candidate.candidateId}>
                      <TableCell className="font-medium text-slate-900">
                        {candidate.profile?.name ?? candidate.anonymousDisplayCode}
                      </TableCell>
                      <TableCell>{formatPercent(candidate.matchScore)}</TableCell>
                      <TableCell>
                        <StatusBadge status={candidate.consentStatus ?? "pending"} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={candidate.verificationStatus} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyTable
                title="No candidate matches"
                description="Matches appear after jobs, candidate resumes, and credentials exist in the backend."
                columns={["Candidate", "Match", "Consent", "Verified"]}
              />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
