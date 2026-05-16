import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandLogoProps = {
  compact?: boolean;
  className?: string;
};

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Image
        src="/drukcred-logo.svg"
        alt=""
        width={44}
        height={44}
        className="h-11 w-11 shrink-0 rounded-full bg-white shadow-sm"
      />
      {!compact ? (
        <div className="min-w-0">
          <p className="truncate text-base font-bold leading-none">DrukCred</p>
          <p className="mt-1 truncate text-[13px] text-white/70">
            Verified digital credentials
          </p>
        </div>
      ) : null}
    </div>
  );
}

