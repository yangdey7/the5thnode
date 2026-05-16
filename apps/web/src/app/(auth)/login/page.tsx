import { Suspense } from "react";

import { LoginExperience } from "@/features/auth";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-brand-background">
      <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading login...</div>}>
        <LoginExperience />
      </Suspense>
    </main>
  );
}
