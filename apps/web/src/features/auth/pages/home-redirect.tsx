"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/features/auth/store";
import { getRoleDashboardPath } from "@/types";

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
    <main className="flex min-h-screen items-center justify-center bg-brand-background px-4">
      <Skeleton className="h-14 w-14 rounded-2xl" />
    </main>
  );
}
