import {
  BadgeCheck,
  BellRing,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Gauge,
  LockKeyhole,
  ScrollText,
  SearchCheck,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon
} from "lucide-react";

import { getRoleDashboardPath, type Role } from "@/types";

export type SidebarNavItem = {
  label: string;
  slug: string;
  href: string;
  icon: LucideIcon;
};

type NavDefinition = Array<Omit<SidebarNavItem, "href">>;

const navDefinitions: Record<Role, NavDefinition> = {
  candidate: [
    { label: "Dashboard", slug: "dashboard", icon: Gauge },
    { label: "My Credentials", slug: "my-credentials", icon: BadgeCheck },
    { label: "Resume", slug: "resume", icon: FileText },
    { label: "Degree Requests", slug: "degree-requests", icon: FileCheck2 },
    { label: "Applications", slug: "applications", icon: BriefcaseBusiness },
    { label: "Employer Requests", slug: "employer-requests", icon: ClipboardCheck },
    { label: "Settings", slug: "settings", icon: Settings }
  ],
  institution: [
    { label: "Dashboard", slug: "dashboard", icon: Gauge },
    { label: "Issue Credential", slug: "issue-credential", icon: FileCheck2 },
    { label: "Credentials", slug: "credentials", icon: BadgeCheck },
    { label: "Pending Requests", slug: "pending-requests", icon: SearchCheck },
    { label: "Reports", slug: "reports", icon: ScrollText },
    { label: "Settings", slug: "settings", icon: Settings }
  ],
  employer: [
    { label: "Dashboard", slug: "dashboard", icon: Gauge },
    { label: "Job Posts", slug: "job-posts", icon: BriefcaseBusiness },
    { label: "Candidates", slug: "candidates", icon: Users },
    { label: "Verification", slug: "verification", icon: ShieldCheck },
    { label: "Requests", slug: "requests", icon: BellRing },
    { label: "Settings", slug: "settings", icon: Settings }
  ],
  admin: [
    { label: "Dashboard", slug: "dashboard", icon: Gauge },
    { label: "Institutions", slug: "institutions", icon: Building2 },
    { label: "Credentials", slug: "credentials", icon: BadgeCheck },
    { label: "Logs", slug: "logs", icon: ScrollText },
    { label: "Security", slug: "security", icon: LockKeyhole },
    { label: "Settings", slug: "settings", icon: Settings }
  ]
};

export const sidebarNavigation: Record<Role, SidebarNavItem[]> = {
  candidate: navDefinitions.candidate.map((item) => ({
    ...item,
    href: getRoleDashboardPath("candidate", item.slug)
  })),
  institution: navDefinitions.institution.map((item) => ({
    ...item,
    href: getRoleDashboardPath("institution", item.slug)
  })),
  employer: navDefinitions.employer.map((item) => ({
    ...item,
    href: getRoleDashboardPath("employer", item.slug)
  })),
  admin: navDefinitions.admin.map((item) => ({
    ...item,
    href: getRoleDashboardPath("admin", item.slug)
  }))
};

export function getNavItem(role: Role, slug: string) {
  return sidebarNavigation[role].find((item) => item.slug === slug) ?? sidebarNavigation[role][0];
}

