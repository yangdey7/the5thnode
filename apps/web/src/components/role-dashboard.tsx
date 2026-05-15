import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  FileCheck2,
  Search,
  ShieldCheck,
  Users
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { roleLabels, type Role } from "@/lib/types";

type Metric = {
  label: string;
  value: string;
  tone: "emerald" | "amber" | "sky" | "rose";
};

type Panel = {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: Array<{
    label: string;
    value: string;
    status?: string;
  }>;
};

const toneClassName: Record<Metric["tone"], string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200"
};

const dashboardContent: Record<
  Role,
  {
    heading: string;
    subheading: string;
    metrics: Metric[];
    panels: Panel[];
  }
> = {
  candidate: {
    heading: "Candidate Dashboard",
    subheading: "Resume, credential portfolio, job matches, and consent requests.",
    metrics: [
      { label: "Verified credentials", value: "3", tone: "emerald" },
      { label: "Pending consent", value: "2", tone: "amber" },
      { label: "Job matches", value: "7", tone: "sky" }
    ],
    panels: [
      {
        title: "Resume",
        icon: FileCheck2,
        items: [
          { label: "Latest file", value: "karma-dorji-resume.pdf", status: "ready" },
          { label: "Extracted skills", value: "React, TypeScript, SQL", status: "draft" }
        ]
      },
      {
        title: "Credentials",
        icon: BadgeCheck,
        items: [
          { label: "BSc Computer Science", value: "Royal Thimphu College", status: "active" },
          { label: "Cloud Foundations", value: "Bhutan Digital Works", status: "active" }
        ]
      },
      {
        title: "Consent",
        icon: ClipboardCheck,
        items: [
          { label: "Druk Talent", value: "Full profile access", status: "pending" },
          { label: "TechPark Bhutan", value: "Credential-only access", status: "approved" }
        ]
      }
    ]
  },
  institution: {
    heading: "Institution Dashboard",
    subheading: "Candidate lookup, credential issuance, and issued credential tracking.",
    metrics: [
      { label: "Issued credentials", value: "24", tone: "emerald" },
      { label: "Draft requests", value: "4", tone: "amber" },
      { label: "Revoked", value: "1", tone: "rose" }
    ],
    panels: [
      {
        title: "Candidate Search",
        icon: Search,
        items: [
          { label: "Karma Dorji", value: "CS graduate", status: "eligible" },
          { label: "Pema Wangmo", value: "Data analyst", status: "eligible" }
        ]
      },
      {
        title: "Issue Credential",
        icon: FileCheck2,
        items: [
          { label: "Credential type", value: "Degree certificate", status: "draft" },
          { label: "Hash anchor", value: "Generated on issue", status: "locked" }
        ]
      },
      {
        title: "Issued Credentials",
        icon: BadgeCheck,
        items: [
          { label: "BSc Computer Science", value: "2026 cohort", status: "active" },
          { label: "Diploma in AI", value: "2025 cohort", status: "active" }
        ]
      }
    ]
  },
  employer: {
    heading: "Employer Dashboard",
    subheading: "Job posting, anonymized matches, and candidate access requests.",
    metrics: [
      { label: "Open jobs", value: "5", tone: "sky" },
      { label: "Strong matches", value: "18", tone: "emerald" },
      { label: "Access pending", value: "6", tone: "amber" }
    ],
    panels: [
      {
        title: "Job Posting",
        icon: BriefcaseBusiness,
        items: [
          { label: "Frontend Engineer", value: "React, API integration", status: "open" },
          { label: "Data Associate", value: "SQL, dashboards", status: "open" }
        ]
      },
      {
        title: "Matches",
        icon: Search,
        items: [
          { label: "Candidate A-104", value: "92% match", status: "anonymous" },
          { label: "Candidate B-217", value: "86% match", status: "anonymous" }
        ]
      },
      {
        title: "Access Requests",
        icon: ClipboardCheck,
        items: [
          { label: "Candidate A-104", value: "Full profile", status: "pending" },
          { label: "Candidate B-217", value: "Credentials", status: "approved" }
        ]
      }
    ]
  },
  admin: {
    heading: "Admin Dashboard",
    subheading: "Users, institutions, audit activity, and platform oversight.",
    metrics: [
      { label: "Users", value: "128", tone: "sky" },
      { label: "Institutions", value: "9", tone: "emerald" },
      { label: "Audit events", value: "312", tone: "amber" }
    ],
    panels: [
      {
        title: "Users",
        icon: Users,
        items: [
          { label: "Candidates", value: "92 registered", status: "active" },
          { label: "Employers", value: "27 registered", status: "active" }
        ]
      },
      {
        title: "Institutions",
        icon: Building2,
        items: [
          { label: "Royal Thimphu College", value: "verified issuer", status: "active" },
          { label: "Jigme Namgyel Engineering College", value: "verified issuer", status: "active" }
        ]
      },
      {
        title: "Logs",
        icon: ShieldCheck,
        items: [
          { label: "Credential verified", value: "2 minutes ago", status: "valid" },
          { label: "Consent approved", value: "16 minutes ago", status: "approved" }
        ]
      }
    ]
  }
};

export function RoleDashboard({ role }: { role: Role }) {
  const content = dashboardContent[role];

  return (
    <div className="mx-auto grid max-w-7xl gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="outline">{roleLabels[role]}</Badge>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal">{content.heading}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{content.subheading}</p>
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {content.metrics.map((metric) => (
          <Card key={metric.label} className="shadow-sm">
            <CardContent className="p-5">
              <div
                className={`inline-flex rounded-md px-2.5 py-1 text-xs font-medium ring-1 ${toneClassName[metric.tone]}`}
              >
                {metric.label}
              </div>
              <p className="mt-4 text-3xl font-semibold">{metric.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        {content.panels.map((panel) => {
          const Icon = panel.icon;

          return (
            <Card key={panel.title} className="shadow-sm">
              <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle className="text-base">{panel.title}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                {panel.items.map((item) => (
                  <div key={`${panel.title}-${item.label}`} className="rounded-md border bg-background p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-medium">{item.label}</p>
                      {item.status ? <Badge variant="secondary">{item.status}</Badge> : null}
                    </div>
                    <p className="mt-1 truncate text-sm text-muted-foreground">{item.value}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

