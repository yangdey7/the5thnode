import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type DashboardSectionProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
};

export function DashboardSection({
  eyebrow,
  title,
  description,
  action,
  children,
}: DashboardSectionProps) {
  return (
    <section className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {eyebrow ? (
            <Badge variant="outline" className="bg-white text-primary">
              {eyebrow}
            </Badge>
          ) : null}
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
            {title}
          </h2>
          {description ? (
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

type InsightCardProps = {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  trend?: string;
  tone?: "primary" | "gold" | "success" | "warning";
  children?: React.ReactNode;
};

const toneClasses = {
  primary: "bg-slate-100 text-primary",
  gold: "bg-brand-gold/10 text-brand-slate",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-slate-700",
};

export function InsightCard({
  label,
  value,
  detail,
  icon: Icon,
  trend,
  tone = "primary",
  children,
}: InsightCardProps) {
  return (
    <Card className="transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
              {value}
            </p>
            <p className="mt-2 text-sm text-slate-500">{detail}</p>
          </div>
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl",
              toneClasses[tone],
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        {children ? <div className="mt-5">{children}</div> : null}
        {trend ? (
          <p className="mt-4 text-[13px] font-medium text-primary">{trend}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function ProgressRing({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <div
        className="grid h-24 w-24 place-items-center rounded-full"
        style={{
          background: `conic-gradient(#5ED8A3 ${value * 3.6}deg, #DCEBE4 0deg)`,
        }}
      >
        <div className="grid h-16 w-16 place-items-center rounded-full bg-white">
          <span className="text-lg font-bold text-slate-950">{value}%</span>
        </div>
      </div>
      <div>
        <p className="font-semibold text-slate-950">{label}</p>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          Profile, resume, credentials, and privacy preferences.
        </p>
      </div>
    </div>
  );
}

export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label?: string;
}) {
  return (
    <div>
      {label ? (
        <div className="mb-2 flex justify-between text-[13px] text-slate-500">
          <span>{label}</span>
          <span>{value}%</span>
        </div>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-brand-gold transition-all duration-300"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export function MiniBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);

  return (
    <div className="flex h-16 items-end gap-1.5">
      {values.map((value, index) => (
        <div
          key={`${value}-${index}`}
          className="flex-1 rounded-t-md bg-brand-gold/80"
          style={{ height: `${Math.max(18, (value / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

export function StepIndicator({
  steps,
  currentStep,
}: {
  steps: string[];
  currentStep: number;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {steps.map((step, index) => {
        const active = index === currentStep;
        const complete = index < currentStep;

        return (
          <div
            key={step}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
          >
            <div
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold",
                active || complete
                  ? "bg-primary text-white"
                  : "bg-slate-100 text-slate-500",
              )}
            >
              {index + 1}
            </div>
            <p
              className={cn(
                "text-sm font-medium",
                active ? "text-slate-950" : "text-slate-500",
              )}
            >
              {step}
            </p>
          </div>
        );
      })}
    </div>
  );
}
