import { AlertCircle, BadgeCheck, ShieldCheck } from "lucide-react";

import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { API_BASE_URL } from "@/services/api-client";
import type { PublicCredentialVerification } from "@/types";

async function getVerificationResult(credentialId: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/verify/${credentialId}`, {
      cache: "no-store"
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as PublicCredentialVerification;
  } catch {
    return null;
  }
}

export default async function VerifyCredentialPage({
  params
}: {
  params: Promise<{
    credentialId: string;
  }>;
}) {
  const { credentialId } = await params;
  const verification = await getVerificationResult(credentialId);
  const credential = verification?.credential;

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-background px-4 py-10">
      <Card className="w-full max-w-2xl">
        <CardContent className="p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-primary">
                {verification?.valid ? (
                  <BadgeCheck className="h-7 w-7" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-7 w-7" aria-hidden="true" />
                )}
              </div>
              <h1 className="mt-5 text-2xl">Credential Verification</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
                This public page verifies the credential against the DrukCred backend and exposes only public-safe
                credential details.
              </p>
            </div>
            {verification ? <StatusBadge status={verification.result} /> : <Badge variant="outline">API unavailable</Badge>}
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-slate-500">Credential ID</p>
            <p className="mt-2 break-all font-mono text-sm text-slate-800">{credentialId}</p>
          </div>

          {credential ? (
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["Title", credential.title],
                ["Type", credential.credentialType],
                ["Candidate", credential.candidateName],
                ["Institution", credential.institutionName],
                ["Issued", new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(credential.issuedAt))],
                ["Hash", credential.hash.slice(0, 16).toUpperCase()]
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <dt className="text-[13px] font-medium text-slate-500">{label}</dt>
                  <dd className="mt-2 break-words text-sm font-semibold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 text-slate-500" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">No public credential returned</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    The credential may be missing, revoked, expired, or the API may not be running on port 4000.
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
