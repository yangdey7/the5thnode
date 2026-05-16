"use client";

import { Bell, Inbox } from "lucide-react";

export function NotificationDropdown() {
  return (
    <div className="w-80 space-y-1">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-sm font-semibold text-slate-900">Notifications</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-center">
        <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-white text-primary shadow-sm">
          <Inbox className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm font-semibold text-slate-900">
          No notifications
        </p>
        <p className="mt-1 text-[13px] leading-5 text-slate-500">
          Credential, consent, and verification updates will appear here.
        </p>
      </div>
    </div>
  );
}

export function NotificationTrigger() {
  return (
    <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50">
      <span className="sr-only">Open notifications</span>
      <Bell className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}
