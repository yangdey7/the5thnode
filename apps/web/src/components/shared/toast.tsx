"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type ToastMessage, useToastStore } from "@/store/toast-store";

const toastTone = {
  success: {
    icon: CheckCircle2,
    className: "border-brand-gold/30 bg-white text-slate-900",
    iconClassName: "bg-brand-gold/10 text-brand-slate",
  },
  error: {
    icon: AlertCircle,
    className: "border-red-200 bg-white text-slate-900",
    iconClassName: "bg-red-50 text-red-600",
  },
  info: {
    icon: Info,
    className: "border-slate-200 bg-white text-slate-900",
    iconClassName: "bg-slate-100 text-primary",
  },
};

function ToastItem({ toast }: { toast: ToastMessage }) {
  const removeToast = useToastStore((state) => state.removeToast);
  const tone = toastTone[toast.tone];
  const Icon = tone.icon;

  useEffect(() => {
    const timeout = window.setTimeout(() => removeToast(toast.id), 4200);

    return () => window.clearTimeout(timeout);
  }, [removeToast, toast.id]);

  return (
    <div
      className={cn(
        "toast-enter pointer-events-auto rounded-2xl border p-4 shadow-xl",
        tone.className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex gap-3">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", tone.iconClassName)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{toast.title}</p>
          {toast.description ? <p className="mt-1 text-xs leading-5 text-slate-500">{toast.description}</p> : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          aria-label="Dismiss notification"
          onClick={() => removeToast(toast.id)}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] grid w-[calc(100vw-2rem)] max-w-sm gap-3">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
