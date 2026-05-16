"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, Building2, ShieldCheck, Users } from "lucide-react";

import { MetricCard } from "@/components/cards/metric-card";
import { DashboardError, DashboardLoading } from "@/components/dashboard/api-state";
import { EmptyTable } from "@/components/tables/empty-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getNavItem } from "@/constants/navigation";
import { useAuthStore } from "@/features/auth/store";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { formatDate, shortId } from "@/lib/format";
import { getErrorMessage } from "@/services/api-client";
import { fetchAdminDashboard } from "@/services/dashboard-service";

export function AdminDashboard() {
  const token = useAuthStore((state) => state.token);
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("admin", activeSlug);
  const { data, error, isLoading } = useQuery({
    queryKey: ["admin-dashboard", token],
    queryFn: () => fetchAdminDashboard(token ?? ""),
    enabled: Boolean(token)
  });

  if (isLoading || !token) {
    return <DashboardLoading />;
  }

  if (error || !data) {
    return <DashboardError message={getErrorMessage(error)} />;
  }

  const activeUsers = data.users.filter((user) => user.status === "active").length;
  const approvedInstitutions = data.institutions.filter((institution) => institution.status === "approved").length;

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge variant="outline" className="bg-white text-primary">
          Admin API workspace
        </Badge>
        <h2 className="mt-4">{navItem.label}</h2>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-slate-500">
          Admin governance screens now read users, institutions, verification logs, and credentials from protected API
          endpoints.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <MetricCard label="Users" value={String(data.users.length)} detail={`${activeUsers} active accounts`} icon={Users} />
        <MetricCard
          label="Institutions"
          value={String(data.institutions.length)}
          detail={`${approvedInstitutions} approved issuers`}
          icon={Building2}
        />
        <MetricCard
          label="Verification logs"
          value={String(data.verificationLogs.length)}
          detail="Public checks recorded by API"
          icon={BarChart3}
        />
        <MetricCard
          label="Credentials"
          value={String(data.credentials.length)}
          detail="Platform credential registry"
          icon={ShieldCheck}
          tone="gold"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Users</CardTitle>
            <CardDescription>Fetched from GET /api/admin/users.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.users.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>NDI</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.users.slice(0, 8).map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-slate-900">{user.name}</TableCell>
                      <TableCell className="capitalize">{user.role}</TableCell>
                      <TableCell>
                        <StatusBadge status={user.status} />
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-slate-500">{user.ndiId}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyTable title="No users" description="Seed the backend to populate the user registry." columns={["Name", "Role", "Status", "NDI"]} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Verification Logs</CardTitle>
            <CardDescription>Fetched from GET /api/admin/verification-logs.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.verificationLogs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Result</TableHead>
                    <TableHead>Credential</TableHead>
                    <TableHead>Hash</TableHead>
                    <TableHead>Checked</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.verificationLogs.slice(0, 8).map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <StatusBadge status={log.result} />
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-slate-500">
                        {log.credentialId ? shortId(log.credentialId) : "None"}
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-slate-500">
                        {log.hash ? shortId(log.hash) : "None"}
                      </TableCell>
                      <TableCell>{formatDate(log.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyTable
                title="No verification logs"
                description="Public verification checks will appear here after /verify/:credentialId is visited."
                columns={["Result", "Credential", "Hash", "Checked"]}
              />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
