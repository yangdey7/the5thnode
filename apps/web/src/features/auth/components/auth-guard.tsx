"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/features/auth/store";
import { getRoleDashboardPath, type Role } from "@/types";

type AuthGuardProps = {
  allowedRole?: Role;
  children: React.ReactNode;
};

export function AuthGuard({ allowedRole, children }: AuthGuardProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isHydrated, user } = useAuthStore();

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (allowedRole && user.role !== allowedRole) {
      router.replace(getRoleDashboardPath(user.role));
    }
  }, [allowedRole, isHydrated, pathname, router, user]);

  if (!isHydrated || !user || (allowedRole && user.role !== allowedRole)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-background px-4">
        <div className="w-full max-w-sm rounded-2xl border bg-white p-6 shadow-sm">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-5 h-12 w-full" />
          <Skeleton className="mt-3 h-12 w-full" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
