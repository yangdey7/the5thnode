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
import { useState } from "react";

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
import { adminMock } from "@/features/dashboard/data/day2-mock-data";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import { cn } from "@/lib/utils";
import { useToastStore } from "@/store/toast-store";

const analyticsIcons = [Users, Building2, FileCheck2, ShieldAlert, BarChart3];

const alertClasses = {
  high: "border-red-200 bg-red-50 text-red-700",
  medium: "border-brand-gold/30 bg-brand-gold/10 text-slate-700",
  low: "border-slate-200 bg-slate-50 text-slate-700",
};

export function AdminDashboard() {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("admin", activeSlug);
  const [decisions, setDecisions] = useState<
    Record<string, "approved" | "rejected">
  >({});
  const addToast = useToastStore((state) => state.addToast);

  function decideInstitution(name: string, decision: "approved" | "rejected") {
    setDecisions((prev) => ({
      ...prev,
      [name]: decision,
    }));
    addToast({
      tone: decision === "approved" ? "success" : "info",
      title: decision === "approved" ? "Institution Approved" : "Institution Rejected",
      description: `${name} has been marked ${decision} in the demo queue.`,
    });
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
          Enterprise administration view for institutions, credential oversight,
          security signals, and operational audit logs. This is mock Day 2 data
          for demo readiness.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {adminMock.analytics.map((metric, index) => (
          <InsightCard
            key={metric.label}
            label={metric.label}
            value={metric.value}
            detail={metric.detail}
            trend={metric.trend}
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
          description="Review institution onboarding requests with clear approval, rejection, and inspection actions."
        >
          <div className="grid gap-4">
            {adminMock.institutions.map((institution) => {
              const decision = decisions[institution.name];

              return (
                <Card
                  key={institution.name}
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
                            Owner: {institution.owner}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Badge variant="outline">
                              {institution.status}
                            </Badge>
                            <Badge variant="outline">
                              {institution.submitted}
                            </Badge>
                            {decision ? (
                              <StatusBadge status={decision} />
                            ) : (
                              <StatusBadge status="pending" />
                            )}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {institution.documents.map((document) => (
                              <span
                                key={document}
                                className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-medium text-slate-600"
                              >
                                <FileCheck2
                                  className="mr-1.5 h-3.5 w-3.5 text-primary"
                                  aria-hidden="true"
                                />
                                {document}
                              </span>
                            ))}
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
                          onClick={() => decideInstitution(institution.name, "approved")}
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
                          onClick={() => decideInstitution(institution.name, "rejected")}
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
            })}
          </div>
        </DashboardSection>

        <DashboardSection
          eyebrow="Security"
          title="Monitoring"
          description="Fraud and operational risk indicators with severity levels."
        >
          <Card>
            <CardContent className="grid gap-4 p-6">
              {adminMock.alerts.map((alert) => (
                <div
                  key={alert.title}
                  className={cn(
                    "rounded-2xl border p-4",
                    alertClasses[alert.level as keyof typeof alertClasses],
                  )}
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{alert.title}</p>
                        <span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-semibold uppercase">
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
        eyebrow="Audit"
        title="Operational Activity"
        description="Audit log table foundation for credential, consent, institution, and public verification events."
      >
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Audit Logs</CardTitle>
                <CardDescription>
                  Mock operational activity feed with IP placeholders.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={() =>
                  addToast({
                    tone: "info",
                    title: "Security Export Ready",
                    description: "Audit logs are prepared for a secure export in the demo flow.",
                  })
                }
              >
                <LockKeyhole className="mr-2 h-4 w-4" aria-hidden="true" />
                Security Export
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {adminMock.logs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adminMock.logs.map((log) => (
                    <TableRow key={`${log.action}-${log.time}`}>
                      <TableCell className="font-medium text-slate-900">
                        {log.action}
                      </TableCell>
                      <TableCell>{log.user}</TableCell>
                      <TableCell>{log.time}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={
                            log.status === "Success" ? "active" : "pending"
                          }
                          label={log.status}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-slate-500">
                        {log.ip}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                icon={LockKeyhole}
                title="No audit logs yet"
                description="Credential, consent, institution, and verification events will appear here when activity is recorded."
              />
            )}
          </CardContent>
        </Card>
      </DashboardSection>
    </div>
  );
}
