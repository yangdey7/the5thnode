"use client";

import { Bell, CheckCircle2, Clock3, Info, XCircle } from "lucide-react";

import { mockNotifications } from "@/constants/notifications";
import { cn } from "@/lib/utils";

const notificationTone = {
  success: {
    icon: CheckCircle2,
    className: "bg-slate-100 text-primary"
  },
  pending: {
    icon: Clock3,
    className: "bg-brand-gold/10 text-brand-slate"
  },
  error: {
    icon: XCircle,
    className: "bg-slate-100 text-slate-700"
  },
  info: {
    icon: Info,
    className: "bg-slate-100 text-primary"
  }
};

export function NotificationDropdown() {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-sm font-semibold text-slate-900">Notifications</p>
        <span className="rounded-full bg-brand-gold px-2 py-0.5 text-[11px] font-semibold text-slate-900">4 new</span>
      </div>
      {mockNotifications.map((notification) => {
        const tone = notificationTone[notification.tone];
        const Icon = tone.icon;

        return (
          <div key={notification.title} className="flex gap-3 rounded-xl px-3 py-3 transition duration-200 hover:bg-slate-50">
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", tone.className)}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-slate-900">{notification.title}</span>
              <span className="mt-1 block text-[13px] leading-5 text-slate-500">{notification.detail}</span>
              <span className="mt-1 block text-[12px] text-slate-400">{notification.time}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function NotificationTrigger() {
  return (
    <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50">
      <span className="sr-only">Open notifications</span>
      <Bell className="h-4 w-4" aria-hidden="true" />
      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-gold" />
    </span>
  );
}
