"use client";

import { useState } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { getNavItem } from "@/constants/navigation";
import { roleLabels } from "@/constants/roles";
import { AuthGuard } from "@/features/auth";
import { useAuthStore } from "@/features/auth/store";
import { useDashboardSection } from "@/hooks/use-dashboard-section";
import type { Role } from "@/types";

type DashboardShellProps = {
  children: React.ReactNode;
};

export function DashboardShell({ children }: DashboardShellProps) {
  const { user } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const role = user?.role ?? "candidate";
  const activeSlug = useDashboardSection();
  const activeItem = getNavItem(role as Role, activeSlug);

  return (
    <AuthGuard>
      <div className="min-h-screen bg-brand-background lg:grid lg:grid-cols-[260px_1fr]">
        <Sidebar role={role as Role} activeSlug={activeItem.slug} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="min-w-0">
          {user ? (
            <Topbar
              role={role as Role}
              user={user}
              title={activeItem?.label ?? roleLabels[role as Role]}
              onMenuClick={() => setSidebarOpen(true)}
            />
          ) : null}
          <main className="route-fade mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
