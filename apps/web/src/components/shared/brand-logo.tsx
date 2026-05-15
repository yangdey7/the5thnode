import { BadgeCheck } from "lucide-react";

import { cn } from "@/lib/utils";

type BrandLogoProps = {
  compact?: boolean;
  className?: string;
};

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-primary shadow-sm">
        <BadgeCheck className="h-6 w-6" aria-hidden="true" />
      </div>
      {!compact ? (
        <div className="min-w-0">
          <p className="truncate text-base font-bold leading-none">DrukCred</p>
          <p className="mt-1 truncate text-[13px] text-white/70">Trusted credentials</p>
        </div>
      ) : null}
    </div>
  );
}

