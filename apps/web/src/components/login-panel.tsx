"use client";

import { ArrowRight, BadgeCheck, BriefcaseBusiness, Building2, GraduationCap, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import { getRoleDashboardPath, roleLabels, type Role } from "@/lib/types";

const roleOptions: Array<{
  role: Role;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  detail: string;
}> = [
  {
    role: "candidate",
    icon: GraduationCap,
    title: "Candidate",
    detail: "Resume, credentials, jobs, consent"
  },
  {
    role: "institution",
    icon: Building2,
    title: "Institution",
    detail: "Candidate search and credential issuance"
  },
  {
    role: "employer",
    icon: BriefcaseBusiness,
    title: "Employer",
    detail: "Job posts, matches, access requests"
  },
  {
    role: "admin",
    icon: ShieldCheck,
    title: "Admin",
    detail: "Users, institutions, audit logs"
  }
];

export function LoginPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isHydrated, loginWithRole, user } = useAuthStore();
  const [selectedRole, setSelectedRole] = useState<Role>("candidate");

  const nextPath = useMemo(() => searchParams.get("next"), [searchParams]);

  useEffect(() => {
    if (isHydrated && user) {
      router.replace(getRoleDashboardPath(user.role));
    }
  }, [isHydrated, router, user]);

  function handleLogin() {
    const loggedInUser = loginWithRole(selectedRole);

    if (nextPath?.startsWith("/dashboard")) {
      router.replace(nextPath);
      return;
    }

    router.replace(getRoleDashboardPath(loggedInUser.role));
  }

  return (
    <section className="grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
      <div className="flex min-h-[44vh] flex-col justify-between bg-[#10201f] px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:px-12">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-white text-[#10201f]">
            <BadgeCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-semibold leading-none">5th Node</p>
            <p className="mt-1 text-sm text-white/70">Credential trust workspace</p>
          </div>
        </div>

        <div className="max-w-xl py-12">
          <Badge className="border-white/20 bg-white/10 text-white hover:bg-white/10">Mock NDI</Badge>
          <h1 className="mt-6 text-4xl font-semibold tracking-normal text-balance sm:text-5xl">
            Role-based access for verifiable hiring.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/70">
            Choose a demo identity to enter the dashboard shell with the same roles and status contracts planned for the API.
          </p>
        </div>

        <div className="grid gap-3 text-sm text-white/70 sm:grid-cols-3">
          <div>
            <p className="font-medium text-white">Credentials</p>
            <p>active, revoked, expired, reissued</p>
          </div>
          <div>
            <p className="font-medium text-white">Consent</p>
            <p>pending, approved, rejected, revoked</p>
          </div>
          <div>
            <p className="font-medium text-white">Verification</p>
            <p>valid, revoked, expired, not_found</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-10 sm:px-10">
        <Card className="w-full max-w-xl border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl">Sign in with mock NDI</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3">
              {roleOptions.map((option) => {
                const Icon = option.icon;
                const isSelected = selectedRole === option.role;

                return (
                  <button
                    key={option.role}
                    type="button"
                    onClick={() => setSelectedRole(option.role)}
                    className={cn(
                      "flex min-h-20 w-full items-center gap-4 rounded-md border bg-card px-4 py-3 text-left transition hover:border-primary/50 hover:bg-secondary/70",
                      isSelected && "border-primary bg-primary/5 ring-2 ring-primary/10"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground",
                        isSelected && "bg-primary text-primary-foreground"
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{option.title}</span>
                      <span className="mt-1 block text-sm leading-5 text-muted-foreground">{option.detail}</span>
                    </span>
                    <Badge variant={isSelected ? "default" : "secondary"}>{roleLabels[option.role]}</Badge>
                  </button>
                );
              })}
            </div>

            <Button className="h-11 w-full" onClick={handleLogin} disabled={!isHydrated}>
              Continue
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
