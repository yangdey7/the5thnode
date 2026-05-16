import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type MetricCardProps = {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone?: "primary" | "gold" | "slate";
};

const tones = {
  primary: "bg-slate-100 text-primary",
  gold: "bg-brand-gold/10 text-brand-slate",
  slate: "bg-slate-100 text-slate-600"
};

export function MetricCard({ label, value, detail, icon: Icon, tone = "primary" }: MetricCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
            <p className="mt-2 text-sm text-slate-500">{detail}</p>
          </div>
          <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl", tones[tone])}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
