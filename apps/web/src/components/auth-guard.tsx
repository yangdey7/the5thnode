"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuthStore } from "@/lib/auth-store";
import { getRoleDashboardPath, type Role } from "@/lib/types";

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
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="h-10 w-10 animate-pulse rounded-md bg-primary/20" />
      </div>
    );
  }

  return <>{children}</>;
}

