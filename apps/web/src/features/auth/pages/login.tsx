"use client";

import { ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { roleLabels, roleOptions } from "@/constants/roles";
import { LoginVisual } from "@/features/auth/components/login-visual";
import { RoleSelectionCard } from "@/features/auth/components/role-selection-card";
import { useAuthStore } from "@/features/auth/store";
import { ApiRequestError, getErrorMessage } from "@/services/api-client";
import { createNdiLoginSession, getNdiLoginSession, loginWithMockNdi } from "@/services/auth-service";
import { getRoleDashboardPath, type NdiLoginSession, type Role } from "@/types";

export function LoginExperience() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isHydrated, setSession, user } = useAuthStore();
  const [selectedRole, setSelectedRole] = useState<Role>("candidate");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ndiSession, setNdiSession] = useState<NdiLoginSession | null>(null);
  const nextPath = useMemo(() => searchParams.get("next"), [searchParams]);
  const pendingNdiSessionId =
    ndiSession?.mode === "ndi" && ndiSession.status === "pending"
      ? ndiSession.sessionId
      : null;

  useEffect(() => {
    if (isHydrated && user) {
      router.replace(getRoleDashboardPath(user.role));
    }
  }, [isHydrated, router, user]);

  const completeLogin = useCallback(
    (session: { user: { role: Role } } & Parameters<typeof setSession>[0]) => {
      const loggedInUser = setSession(session);

      if (nextPath && /^\/(admin|candidate|institution|employer)(\/|\?|$)/.test(nextPath)) {
        router.replace(nextPath);
        return;
      }

      router.replace(getRoleDashboardPath(loggedInUser.role));
    },
    [nextPath, router, setSession]
  );

  useEffect(() => {
    if (!pendingNdiSessionId) {
      return;
    }

    const sessionId = pendingNdiSessionId;
    let isActive = true;

    async function pollForApproval() {
      try {
        const latestSession = await getNdiLoginSession(sessionId);

        if (!isActive) {
          return;
        }

        setNdiSession(latestSession);

        if (latestSession.status === "approved" && latestSession.auth) {
          completeLogin(latestSession.auth);
          return;
        }

        if (latestSession.status === "failed" || latestSession.status === "expired") {
          setLoginError(latestSession.error ?? "Bhutan NDI login request could not be completed.");
        }
      } catch (error) {
        setLoginError(getErrorMessage(error));
      }
    }

    void pollForApproval();
    const intervalId = window.setInterval(pollForApproval, 1500);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [completeLogin, pendingNdiSessionId]);

  async function handleLogin() {
    setIsSubmitting(true);
    setLoginError(null);

    try {
      const session = await createNdiLoginSession(selectedRole);
      setNdiSession(session);
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "ndi_config_incomplete") {
        try {
          const auth = await loginWithMockNdi(selectedRole);
          completeLogin(auth);
          return;
        } catch (fallbackError) {
          setLoginError(getErrorMessage(fallbackError));
          return;
        }
      }

      setLoginError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleCloseNdiModal() {
    setNdiSession(null);
  }

  return (
    <section className="grid min-h-screen bg-brand-background lg:grid-cols-2">
      <LoginVisual />

      <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
        <Card className="w-full max-w-xl border-slate-200/90 shadow-xl shadow-slate-200/60">
          <CardContent className="space-y-7 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 text-primary">
                  <BrandLogo compact />
                  <div>
                    <p className="text-xl font-bold leading-none text-slate-950">DrukCred</p>
                    <p className="mt-1 text-[13px] text-slate-500">Trusted Digital Credentials for Bhutan</p>
                  </div>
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
                  {isSubmitting ? "Generating secure QR..." : "Login with Bhutan NDI"}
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

      <Modal open={Boolean(ndiSession)} title="Scan with Bhutan NDI" onClose={handleCloseNdiModal}>
        {ndiSession ? (
          <div className="grid gap-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
              <Image
                src={ndiSession.qrCodeDataUrl}
                alt="Bhutan NDI login QR code"
                width={224}
                height={224}
                unoptimized
                className="mx-auto h-56 w-56 rounded-xl bg-white p-2 shadow-sm"
              />
              <p className="mt-4 text-sm font-semibold text-slate-900">
                {roleLabels[selectedRole]} passwordless login request
              </p>
              {ndiSession.demoUser ? (
                <p className="mt-1 text-[13px] text-slate-500">
                  Demo identity: {ndiSession.demoUser.name} ({ndiSession.demoUser.ndiId})
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-900">Bhutan NDI Demo app verification</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Scan this QR with the Bhutan NDI Demo app. The QR encodes the exact proofRequestURL returned by the NDI
                proof-request API. After approval, the backend receives the proof over NDI NATS and this page
                signs you in automatically.
              </p>
              {ndiSession.deepLinkURL ? (
                <a
                  href={ndiSession.deepLinkURL}
                  className="mt-4 inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Open Bhutan NDI Demo app
                </a>
              ) : null}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  QR payload / proofRequestURL
                </p>
                <p className="mt-1 break-all font-mono text-[12px] leading-5 text-slate-600">
                  {ndiSession.qrPayload}
                </p>
              </div>
              {!ndiSession.natsSubscribed ? (
                <p className="mt-3 rounded-xl border border-brand-gold/30 bg-brand-gold/10 px-3 py-2 text-[13px] leading-5 text-slate-700">
                  QR creation is real, but login completion needs NDI_NATS_NKEY so wallet proof events can reach this API.
                </p>
              ) : null}
              {ndiSession.error ? (
                <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] leading-5 text-red-700">
                  {ndiSession.error}
                </p>
              ) : null}
              <p className="mt-3 text-[13px] text-slate-500">
                Expires at {new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(new Date(ndiSession.expiresAt))}
              </p>
            </div>

            <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 text-center">
              <p className="text-sm font-semibold text-primary">
                {ndiSession.status === "failed"
                  ? "Bhutan NDI request failed"
                  : "Waiting for Bhutan NDI approval"}
              </p>
              <p className="mt-1 text-[13px] leading-5 text-slate-500">
                {ndiSession.status === "failed"
                  ? "Close this window and generate a new QR to try again."
                  : "This page will redirect automatically after you approve the request in the app."}
              </p>
            </div>

            {loginError ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] leading-5 text-slate-600">
                {loginError}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
