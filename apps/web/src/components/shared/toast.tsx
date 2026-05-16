"use client";

import { CheckCircle2 } from "lucide-react";

export function ToastViewport() {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 hidden w-80 md:block">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
        <div className="flex gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-slate-900">DrukCred ready</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Frontend foundation is running with mock NDI access.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
