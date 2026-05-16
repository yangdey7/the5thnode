"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, BrainCircuit, ClipboardCheck } from "lucide-react";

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
import { fetchCandidateDashboard } from "@/services/dashboard-service";

export function CandidateDashboard() {
  const token = useAuthStore((state) => state.token);
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("candidate", activeSlug);
  const { data, error, isLoading } = useQuery({
    queryKey: ["candidate-dashboard", token],
    queryFn: () => fetchCandidateDashboard(token ?? ""),
    enabled: Boolean(token)
  });

  if (isLoading || !token) {
    return <DashboardLoading />;
  }

  if (error || !data) {
    return <DashboardError message={getErrorMessage(error)} />;
  }

  const latestResume = data.resumes[0];
  const pendingRequests = data.consentRequests.filter((request) => request.status === "pending").length;
  const activeCredentials = data.credentials.filter((credential) => credential.status === "active").length;

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge variant="outline" className="bg-white text-primary">
          Candidate API workspace
        </Badge>
        <h2 className="mt-4">{navItem.label}</h2>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-slate-500">
          Live candidate data from the DrukCred API: credential portfolio, parsed resume skills, AI job matches, applications,
          and consent requests.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          label="Active credentials"
          value={String(activeCredentials)}
          detail={`${data.credentials.length} credential records from backend`}
          icon={BadgeCheck}
        />
        <MetricCard
          label="AI job matches"
          value={String(data.matchedJobs.length)}
          detail={latestResume ? "Ranked from parsed resume skills" : "Upload a resume to improve matches"}
          icon={BrainCircuit}
        />
        <MetricCard
          label="Consent requests"
          value={String(pendingRequests)}
          detail={`${data.consentRequests.length} total employer requests`}
          icon={ClipboardCheck}
          tone="gold"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle>Credential Portfolio</CardTitle>
            <CardDescription>Fetched from GET /api/credentials/me.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.credentials.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Credential</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Issued</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.credentials.slice(0, 5).map((credential) => (
                    <TableRow key={credential.id}>
                      <TableCell className="font-medium text-slate-900">{credential.title}</TableCell>
                      <TableCell>{credential.credentialType}</TableCell>
                      <TableCell>
                        <StatusBadge status={credential.status} />
                      </TableCell>
                      <TableCell>{formatDate(credential.issuedAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyTable
                title="No credentials yet"
                description="Seed or issue a credential from the backend to populate this portfolio."
                columns={["Credential", "Type", "Status", "Issued"]}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resume Intelligence</CardTitle>
            <CardDescription>Fetched from GET /api/resumes/me and GET /api/matching/me/jobs.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">{latestResume?.fileName ?? "No resume uploaded"}</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {latestResume?.summary ?? "Resume parsing will appear here after a PDF upload reaches the backend."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(latestResume?.skills ?? []).slice(0, 6).map((skill) => (
                  <Badge key={skill} variant="outline">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            {data.matchedJobs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job</TableHead>
                    <TableHead>Match</TableHead>
                    <TableHead>Skill evidence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.matchedJobs.slice(0, 4).map((match) => (
                    <TableRow key={match.job.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">{match.job.title}</p>
                        <p className="text-[13px] text-slate-500">{match.job.company}</p>
                      </TableCell>
                      <TableCell>{formatPercent(match.matchScore)}</TableCell>
                      <TableCell>{match.requiredSkillMatches.join(", ") || "No direct skill overlap yet"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
