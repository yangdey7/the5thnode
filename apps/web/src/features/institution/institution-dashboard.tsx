"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, FileCheck2, ShieldCheck } from "lucide-react";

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
import { fetchInstitutionDashboard } from "@/services/dashboard-service";

export function InstitutionDashboard() {
  const token = useAuthStore((state) => state.token);
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("institution", activeSlug);
  const { data, error, isLoading } = useQuery({
    queryKey: ["institution-dashboard", token],
    queryFn: () => fetchInstitutionDashboard(token ?? ""),
    enabled: Boolean(token)
  });

  if (isLoading || !token) {
    return <DashboardLoading />;
  }

  if (error || !data) {
    return <DashboardError message={getErrorMessage(error)} />;
  }

  const activeCredentials = data.issuedCredentials.filter((credential) => credential.status === "active").length;
  const revokedCredentials = data.issuedCredentials.filter((credential) => credential.status === "revoked").length;

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge variant="outline" className="bg-white text-primary">
          Institution API workspace
        </Badge>
        <h2 className="mt-4">{navItem.label}</h2>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-slate-500">
          Issued credential data is now loaded from the backend credential registry. New issuance and revocation can use
          the same service layer in the next feature pass.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          label="Issued credentials"
          value={String(data.issuedCredentials.length)}
          detail="Returned from GET /api/credentials/issued"
          icon={FileCheck2}
        />
        <MetricCard
          label="Active anchors"
          value={String(activeCredentials)}
          detail="Credentials currently valid for public checks"
          icon={ShieldCheck}
        />
        <MetricCard
          label="Revoked"
          value={String(revokedCredentials)}
          detail="Lifecycle status from backend"
          icon={BadgeCheck}
          tone="gold"
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Issued Credential Registry</CardTitle>
          <CardDescription>Backend records include hash, QR verification URL, status, and lifecycle dates.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.issuedCredentials.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Credential</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Hash</TableHead>
                  <TableHead>Issued</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.issuedCredentials.slice(0, 8).map((credential) => (
                  <TableRow key={credential.id}>
                    <TableCell className="font-medium text-slate-900">{credential.title}</TableCell>
                    <TableCell>{credential.credentialType}</TableCell>
                    <TableCell>
                      <StatusBadge status={credential.status} />
                    </TableCell>
                    <TableCell className="font-mono text-[12px] text-slate-500">{shortId(credential.hash)}</TableCell>
                    <TableCell>{formatDate(credential.issuedAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyTable
              title="No issued credentials"
              description="Issue credentials through the backend seed data or API to populate this registry."
              columns={["Credential", "Type", "Status", "Hash", "Issued"]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
