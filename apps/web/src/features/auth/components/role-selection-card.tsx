"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Role } from "@/types";

type RoleSelectionCardProps = {
  role: Role;
  label: string;
  icon: LucideIcon;
  selected: boolean;
  onSelect: (role: Role) => void;
};

export function RoleSelectionCard({
  role,
  label,
  icon: Icon,
  selected,
  onSelect
}: RoleSelectionCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(role)}
      className={cn(
        "group flex min-h-[104px] w-full flex-col items-center justify-center gap-3 rounded-2xl border bg-white p-3 text-center shadow-sm hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 sm:p-4",
        selected && "border-primary bg-slate-50 shadow-md ring-2 ring-primary/10"
      )}
    >
      <span
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500",
          selected && "bg-primary text-white"
        )}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block break-words text-sm font-semibold text-slate-900 sm:text-base">{label}</span>
      </span>
    </button>
  );
}
