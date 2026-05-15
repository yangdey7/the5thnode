import { BadgeCheck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

export default async function VerifyCredentialPage({
  params
}: {
  params: Promise<{
    credentialId: string;
  }>;
}) {
  const { credentialId } = await params;

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-background px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardContent className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-primary">
            <BadgeCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl">Credential Verification</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Public verification placeholder for credential ID:
          </p>
          <p className="mt-3 rounded-xl border bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
            {credentialId}
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
