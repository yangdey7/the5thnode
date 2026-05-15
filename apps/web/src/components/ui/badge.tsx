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

type StatusBadgeStatus =
  | "active"
  | "verified"
  | "valid"
  | "approved"
  | "pending"
  | "revoked"
  | "expired"
  | "reissued"
  | "rejected"
  | "closed"
  | "reviewed"
  | "accepted"
  | "disabled"
  | "not_found";

type StatusBadgeProps = {
  status: StatusBadgeStatus;
  label?: string;
  className?: string;
};

const statusIcons: Record<StatusBadgeStatus, typeof CheckCircle2> = {
  active: CheckCircle2,
  verified: CheckCircle2,
  valid: CheckCircle2,
  approved: CheckCircle2,
  accepted: CheckCircle2,
  pending: Clock3,
  reviewed: Clock3,
  reissued: RotateCcw,
  revoked: XCircle,
  expired: RotateCcw,
  rejected: XCircle,
  closed: XCircle,
  disabled: XCircle,
  not_found: XCircle
};

const statusVariant: Record<StatusBadgeStatus, "verified" | "pending" | "revoked" | "expired"> = {
  active: "verified",
  verified: "verified",
  valid: "verified",
  approved: "verified",
  accepted: "verified",
  pending: "pending",
  reviewed: "pending",
  reissued: "expired",
  revoked: "revoked",
  expired: "expired",
  rejected: "revoked",
  closed: "revoked",
  disabled: "revoked",
  not_found: "revoked"
};

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const Icon = statusIcons[status];

  return (
    <Badge variant={statusVariant[status]} className={cn("gap-1.5 capitalize", className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label ?? status.replace("_", " ")}
    </Badge>
  );
}

export { Badge, badgeVariants };
