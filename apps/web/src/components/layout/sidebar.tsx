"use client";

import { LogOut, Settings, X } from "lucide-react";
import Link from "next/link";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { sidebarNavigation } from "@/constants/navigation";
import { roleLabels } from "@/constants/roles";
import { useAuthStore } from "@/features/auth/store";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

type SidebarProps = {
  role: Role;
  activeSlug: string;
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ role, activeSlug, open, onClose }: SidebarProps) {
  const { logout, user } = useAuthStore();
  const navItems = sidebarNavigation[role];

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/40 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-primary text-white shadow-2xl lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 lg:shadow-none",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-20 items-center justify-between px-5">
          <BrandLogo />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="px-4">
          <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
            <p className="text-[13px] font-medium text-white/70">Current role</p>
            <p className="mt-1 text-sm font-semibold">{roleLabels[role]}</p>
          </div>
        </div>

        <nav className="mt-6 flex-1 space-y-1 px-3" aria-label={`${roleLabels[role]} navigation`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSlug === item.slug;

            return (
              <Link
                key={item.slug}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "group flex min-h-11 items-center gap-3 rounded-xl border-l-4 border-transparent px-3 py-2 text-sm font-medium text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                  active && "border-brand-gold bg-white/15 text-white",
                  !active && "hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
            <Avatar name={user?.name ?? "DrukCred User"} className="bg-white text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="truncate text-[12px] text-white/60">{user?.organization}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="ghost"
              className="justify-center text-white hover:bg-white/10 hover:text-white"
              aria-label="Open settings"
            >
              <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
              Settings
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="justify-center text-white hover:bg-white/10 hover:text-white"
              aria-label="Sign out"
              onClick={logout}
            >
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
