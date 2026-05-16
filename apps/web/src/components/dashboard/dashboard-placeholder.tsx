"use client";

import {
  BadgeCheck,
  BarChart3,
  BrainCircuit,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  FileCheck2,
  LockKeyhole,
  ShieldCheck,
  Users
} from "lucide-react";

import { MetricCard } from "@/components/cards/metric-card";
import { EmptyTable } from "@/components/tables/empty-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { getNavItem } from "@/constants/navigation";
import { roleLabels } from "@/constants/roles";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import type { Role } from "@/types";

const roleMetrics = {
  candidate: [
    { label: "Verified credentials", value: "3", detail: "Ready for consent-based sharing", icon: BadgeCheck, tone: "primary" as const },
    { label: "AI matches", value: "7", detail: "Ranked by skills and credential fit", icon: BrainCircuit, tone: "primary" as const },
    { label: "Employer requests", value: "2", detail: "Awaiting candidate approval", icon: ClipboardCheck, tone: "gold" as const }
  ],
  institution: [
    { label: "Issued credentials", value: "24", detail: "Anchored to mock verification records", icon: FileCheck2, tone: "primary" as const },
    { label: "Queue", value: "6", detail: "Draft credentials awaiting review", icon: ClipboardCheck, tone: "gold" as const },
    { label: "Issuer score", value: "98%", detail: "Placeholder trust analytics", icon: ShieldCheck, tone: "primary" as const }
  ],
  employer: [
    { label: "Open job posts", value: "5", detail: "Prepared for AI matching integration", icon: BriefcaseBusiness, tone: "primary" as const },
    { label: "Anonymized candidates", value: "18", detail: "Identity hidden until consent approval", icon: Users, tone: "primary" as const },
    { label: "Verification checks", value: "11", detail: "Mock status pipeline", icon: ShieldCheck, tone: "gold" as const }
  ],
  admin: [
    { label: "Institutions", value: "9", detail: "Issuer directory placeholder", icon: Building2, tone: "primary" as const },
    { label: "Audit events", value: "312", detail: "Credential and consent logs", icon: BarChart3, tone: "primary" as const },
    { label: "Security reviews", value: "4", detail: "Governance queue placeholder", icon: LockKeyhole, tone: "gold" as const }
  ]
};

const sectionCopy: Record<Role, Record<string, string>> = {
  candidate: {
    dashboard: "Candidate trust cockpit with credentials, applications, and consent controls.",
    "my-credentials": "Credential portfolio placeholder with verified, pending, revoked, and expired states.",
    resume: "Resume upload and parsing foundation placeholder.",
    applications: "Applications table foundation for future employer workflows.",
    "employer-requests": "Consent request queue placeholder for candidate-controlled sharing.",
    settings: "Profile, privacy, and notification settings foundation."
  },
  institution: {
    dashboard: "Issuer workspace for credential issuance and verification review.",
    "issue-credential": "Credential issue form placeholder for Day 2 integration.",
    credentials: "Issued credential registry foundation.",
    "verification-queue": "Verification queue and review states placeholder.",
    reports: "Issuer analytics and trust reporting placeholder.",
    settings: "Institution profile and issuer permission settings."
  },
  employer: {
    dashboard: "Employer workspace for roles, anonymized candidates, and consent requests.",
    "job-posts": "Job posting foundation placeholder.",
    candidates: "Anonymized candidate match list placeholder.",
    verification: "Credential verification review placeholder.",
    requests: "Consent request tracking placeholder.",
    settings: "Employer organization and access settings."
  },
  admin: {
    dashboard: "Platform governance overview for institutions, logs, and security.",
    institutions: "Institution onboarding and issuer registry placeholder.",
    credentials: "Credential oversight placeholder.",
    logs: "Audit log table foundation.",
    security: "Security policy and role access placeholder.",
    settings: "Platform configuration placeholder."
  }
};

export function DashboardPlaceholder({ role }: { role: Role }) {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem(role, activeSlug);
  const description = sectionCopy[role][navItem.slug] ?? sectionCopy[role].dashboard;

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Badge variant="outline" className="bg-white text-primary">
              {roleLabels[role]} foundation
            </Badge>
            <h2 className="mt-4">{navItem.label}</h2>
            <p className="mt-2 max-w-3xl text-[15px] leading-7 text-slate-500">{description}</p>
          </div>
          <Tabs
            tabs={[
              { value: "overview", label: "Overview" },
              { value: "activity", label: "Activity" },
              { value: "trust", label: "Trust" }
            ]}
          />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {roleMetrics[role].map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Workspace Pipeline</CardTitle>
            <CardDescription>Placeholder table structure for Day 2 API integration.</CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyTable
              title="No live records yet"
              description="This area is intentionally empty on Day 1. Mock rows will be replaced when backend contracts are ready."
              columns={["Name", "Type", "Status", "Updated"]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trust Status</CardTitle>
            <CardDescription>Reusable badge states and skeleton loading patterns.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="grid grid-cols-2 gap-3">
              <StatusBadge status="verified" />
              <StatusBadge status="pending" />
              <StatusBadge status="revoked" />
              <StatusBadge status="expired" />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">Skeleton loader</p>
                <Badge variant="outline">Loading</Badge>
              </div>
              <div className="mt-4 grid gap-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
