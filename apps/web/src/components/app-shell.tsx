"use client";

import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Users
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { AuthGuard } from "@/components/auth-guard";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuthStore } from "@/lib/auth-store";
import { getRoleDashboardPath, roleLabels, type Role } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const roleIcons: Record<Role, React.ComponentType<{ className?: string }>> = {
  candidate: GraduationCap,
  institution: Building2,
  employer: BriefcaseBusiness,
  admin: ShieldCheck
};

const navByRole: Record<Role, NavItem[]> = {
  candidate: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Resume", icon: FileCheck2 },
    { label: "Credentials", icon: BadgeCheck },
    { label: "Jobs", icon: BriefcaseBusiness },
    { label: "Consent", icon: ClipboardCheck }
  ],
  institution: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Candidate Search", icon: Search },
    { label: "Issue Credential", icon: FileCheck2 },
    { label: "Issued Credentials", icon: BadgeCheck }
  ],
  employer: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Job Posting", icon: BriefcaseBusiness },
    { label: "Matches", icon: Search },
    { label: "Access Requests", icon: ClipboardCheck }
  ],
  admin: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Users", icon: Users },
    { label: "Institutions", icon: Building2 },
    { label: "Logs", icon: ClipboardCheck }
  ]
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuthStore();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const role = user?.role ?? "candidate";
  const RoleIcon = roleIcons[role];
  const navItems = navByRole[role];
  const dashboardPath = getRoleDashboardPath(role);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Toggle navigation"
                onClick={() => setIsMobileNavOpen((current) => !current)}
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Link href={dashboardPath} className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <BadgeCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-sm font-semibold leading-none">5th Node</p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">Verifiable recruitment</p>
                </div>
              </Link>
            </div>

            <div className="flex min-w-0 items-center gap-3">
              <Badge variant="outline" className="hidden shrink-0 gap-1.5 sm:inline-flex">
                <RoleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {roleLabels[role]}
              </Badge>
              <div className="hidden min-w-0 text-right md:block">
                <p className="truncate text-sm font-medium">{user?.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
              <Button type="button" variant="outline" size="icon" aria-label="Sign out" onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </header>

        <div className="grid lg:grid-cols-[280px_1fr]">
          <aside
            className={cn(
              "border-b bg-card px-4 py-4 lg:min-h-[calc(100vh-4rem)] lg:border-b-0 lg:border-r lg:px-5",
              !isMobileNavOpen && "hidden lg:block"
            )}
          >
            <nav className="grid gap-1">
              {navItems.map((item, index) => {
                const Icon = item.icon;
                const isActive = index === 0 && pathname === dashboardPath;

                return (
                  <Link
                    key={item.label}
                    href={dashboardPath}
                    className={cn(
                      buttonVariants({ variant: isActive ? "secondary" : "ghost", size: "sm" }),
                      "h-10 justify-start gap-3 px-3"
                    )}
                    onClick={() => setIsMobileNavOpen(false)}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-6 rounded-md border bg-secondary/45 p-4">
              <p className="text-xs font-medium uppercase text-muted-foreground">Demo flow</p>
              <div className="mt-3 grid gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Login shell
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Role dashboards
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                  API integration
                </div>
              </div>
            </div>
          </aside>

          <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}

