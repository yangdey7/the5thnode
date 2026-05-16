import { AlertTriangle, BadgeCheck, QrCode, RefreshCw, Search, ShieldCheck, XCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { API_BASE_URL } from "@/services/api-client";
import type { PublicCredentialVerification, VerificationStatus } from "@/types";

const verificationConfig: Record<
  VerificationStatus,
  {
    icon: typeof BadgeCheck;
    title: string;
    description: string;
    shell: string;
    iconClassName: string;
  }
> = {
  valid: {
    icon: BadgeCheck,
    title: "Credential verified",
    description: "This credential is active, tamper-evident, and matches the public verification record.",
    shell: "border-brand-gold/30 bg-brand-gold/10",
    iconClassName: "bg-brand-gold/10 text-brand-slate",
  },
  revoked: {
    icon: XCircle,
    title: "Credential revoked",
    description: "This credential was revoked by the issuing institution and should not be accepted.",
    shell: "border-red-200 bg-red-50",
    iconClassName: "bg-red-100 text-red-700",
  },
  expired: {
    icon: AlertTriangle,
    title: "Credential expired",
    description: "This credential passed its validity period. Request an updated credential before relying on it.",
    shell: "border-brand-gold/40 bg-brand-gold/10",
    iconClassName: "bg-brand-gold/15 text-brand-slate",
  },
  not_found: {
    icon: Search,
    title: "Credential not found",
    description: "No public verification record matched this credential ID.",
    shell: "border-slate-200 bg-white",
    iconClassName: "bg-slate-100 text-slate-600",
  },
};

async function getVerificationResult(credentialId: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/verify/${credentialId}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return getEmptyVerificationResult();
    }

    return (await response.json()) as PublicCredentialVerification;
  } catch {
    return getEmptyVerificationResult();
  }
}

function getEmptyVerificationResult(): PublicCredentialVerification {
  return {
    valid: false,
    result: "not_found",
    status: "not_found",
    credential: null,
  };
}

function formatDate(value: string | null) {
  if (!value) {
    return "No expiry";
  }

  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export default async function VerifyCredentialPage({
  params,
}: {
  params: Promise<{
    credentialId: string;
  }>;
}) {
  const { credentialId } = await params;
  const verification = await getVerificationResult(credentialId);
  const credential = verification.credential;
  const config = verificationConfig[verification.result];
  const Icon = config.icon;

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-background px-4 py-10">
      <Card className="route-fade w-full max-w-3xl overflow-hidden">
        <CardContent className="p-0">
          <section className={`border-b p-6 sm:p-8 ${config.shell}`}>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-4">
                <div className={`unlock-pop flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${config.iconClassName}`}>
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </div>
                <div>
                  <Badge variant="outline" className="bg-white/80 text-primary">
                    Public verification
                  </Badge>
                  <div className="mt-4 flex items-center gap-3">
                    <Image
                      src="/drukcred-logo.svg"
                      alt=""
                      width={42}
                      height={42}
                      className="h-10 w-10 rounded-full"
                    />
                    <h1 className="text-3xl font-bold tracking-tight text-slate-950">{config.title}</h1>
                  </div>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{config.description}</p>
                </div>
              </div>
              <StatusBadge status={verification.result} />
            </div>
          </section>

          <section className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
              <div className="mx-auto grid h-44 w-44 place-items-center rounded-2xl border border-[#5ED8A3]/30 bg-white text-[#5ED8A3] shadow-sm">
                <QrCode className="h-24 w-24" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-950">QR verification preview</p>
              <p className="mt-2 break-all font-mono text-[12px] leading-5 text-slate-500">{credentialId}</p>
            </div>

            {credential ? (
              <div className="grid gap-4">
                {[
                  ["Credential title", credential.title],
                  ["Institution", credential.institutionName],
                  ["Issued date", formatDate(credential.issuedAt)],
                  ["Expiration", formatDate(credential.expiresAt)],
                  ["Credential type", credential.credentialType],
                  ["Hash preview", credential.hash.slice(0, 16).toUpperCase()],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-[13px] font-medium text-slate-500">{label}</p>
                    <p className="mt-2 break-words text-sm font-semibold text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid content-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 text-slate-500" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-slate-900">No public credential returned</p>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Check the credential ID or ask the holder to share a fresh QR verification link.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link href={`/verify/${credentialId}`} className={buttonVariants({ variant: "outline" })}>
                    <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                    Retry verification
                  </Link>
                  <Link href="/login" className={buttonVariants({ variant: "default" })}>
                    Back to DrukCred
                  </Link>
                </div>
              </div>
            )}
          </section>

          <section className="border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-8">
            <p className="text-[13px] leading-5 text-slate-500">
              Privacy notice: public verification never displays phone numbers, email addresses, or private profile
              details. Only public-safe credential metadata is shown.
            </p>
          </section>
        </CardContent>
      </Card>
    </main>
  );
}
