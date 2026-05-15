import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { CheckCircle2, Clock3, RotateCcw, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "border-slate-200 bg-white text-foreground",
        verified: "border-primary/20 bg-white text-primary",
        pending: "border-brand-gold/30 bg-brand-gold/10 text-slate-700",
        revoked: "border-slate-200 bg-slate-100 text-slate-700",
        expired: "border-slate-200 bg-slate-100 text-slate-600"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

type StatusBadgeProps = {
  status: "verified" | "pending" | "revoked" | "expired";
  label?: string;
  className?: string;
};

const statusIcons = {
  verified: CheckCircle2,
  pending: Clock3,
  revoked: XCircle,
  expired: RotateCcw
};

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const Icon = statusIcons[status];

  return (
    <Badge variant={status} className={cn("gap-1.5", className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label ?? status}
    </Badge>
  );
}

export { Badge, badgeVariants };
