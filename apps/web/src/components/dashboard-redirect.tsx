"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuthStore } from "@/lib/auth-store";
import { getRoleDashboardPath } from "@/lib/types";

export function DashboardRedirect() {
  const router = useRouter();
  const { isHydrated, user } = useAuthStore();

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    router.replace(user ? getRoleDashboardPath(user.role) : "/login");
  }, [isHydrated, router, user]);

  return <div className="p-8 text-sm text-muted-foreground">Loading dashboard...</div>;
}

