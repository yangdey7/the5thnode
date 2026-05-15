"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { getRoleDashboardPath } from "@/lib/types";
import { useAuthStore } from "@/lib/auth-store";

export function HomeRedirect() {
  const router = useRouter();
  const { isHydrated, user } = useAuthStore();

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    router.replace(user ? getRoleDashboardPath(user.role) : "/login");
  }, [isHydrated, router, user]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="h-10 w-10 animate-pulse rounded-md bg-primary/20" />
    </main>
  );
}

