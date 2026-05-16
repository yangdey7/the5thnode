"use client";

import { ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { roleOptions } from "@/constants/roles";
import { LoginVisual } from "@/features/auth/components/login-visual";
import { RoleSelectionCard } from "@/features/auth/components/role-selection-card";
import { useAuthStore } from "@/features/auth/store";
import { getErrorMessage } from "@/services/api-client";
import { loginWithMockNdi } from "@/services/auth-service";
import { getRoleDashboardPath, type Role } from "@/types";

export function LoginExperience() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isHydrated, setSession, user } = useAuthStore();
  const [selectedRole, setSelectedRole] = useState<Role>("candidate");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nextPath = useMemo(() => searchParams.get("next"), [searchParams]);

  useEffect(() => {
    if (isHydrated && user) {
      router.replace(getRoleDashboardPath(user.role));
    }
  }, [isHydrated, router, user]);

  const completeLogin = useCallback(
    (session: Parameters<typeof setSession>[0]) => {
      const loggedInUser = setSession(session);

      if (nextPath && /^\/(admin|candidate|institution|employer)(\/|\?|$)/.test(nextPath)) {
        router.replace(nextPath);
        return;
      }

      router.replace(getRoleDashboardPath(loggedInUser.role));
    },
    [nextPath, router, setSession]
  );

  async function handleLogin() {
    setIsSubmitting(true);
    setLoginError(null);

    try {
      const auth = await loginWithMockNdi(selectedRole);
      completeLogin(auth);
    } catch (error) {
      setLoginError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="grid min-h-screen bg-brand-background lg:grid-cols-2">
      <LoginVisual />

      <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
        <Card className="w-full max-w-xl border-slate-200/90 shadow-xl shadow-slate-200/60">
          <CardContent className="space-y-7 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 text-primary">
                <BrandLogo compact />
                <div>
                  <p className="text-xl font-bold leading-none text-slate-950">DrukCred</p>
                  <p className="mt-1 text-[13px] text-slate-500">Trusted Digital Credentials for Bhutan</p>
                </div>
              </div>
              <Badge variant="outline" className="hidden bg-white text-primary sm:inline-flex">
                Passwordless NDI
              </Badge>
            </div>

            <div className="space-y-2 text-center">
              <h1 className="text-xl">Sign in securely</h1>
            </div>

            <div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {roleOptions.map((option) => (
                  <RoleSelectionCard
                    key={option.role}
                    role={option.role}
                    label={option.label}
                    icon={option.icon}
                    selected={selectedRole === option.role}
                    onSelect={setSelectedRole}
                  />
                ))}
              </div>

              <div className="mt-12 rounded-2xl border border-primary/20 bg-slate-50 p-4">
                <p className="mb-4 text-center text-[13px] font-medium text-slate-500">Continue with verified identity</p>
                <Button className="h-12 w-full" onClick={handleLogin} disabled={!isHydrated || isSubmitting}>
                  <ShieldCheck className="mr-2 h-5 w-5" aria-hidden="true" />
                  {isSubmitting ? "Signing in..." : "Login with Bhutan NDI"}
                </Button>
                {loginError ? (
                  <p className="mt-4 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] leading-5 text-slate-600">
                    {loginError}
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
