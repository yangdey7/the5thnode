import { Suspense } from "react";

import { LoginPanel } from "@/components/login-panel";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-background">
      <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading login...</div>}>
        <LoginPanel />
      </Suspense>
    </main>
  );
}

