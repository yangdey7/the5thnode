"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type DropdownProps = {
  trigger: React.ReactNode;
  align?: "left" | "right";
  children: React.ReactNode;
};

export function Dropdown({ trigger, align = "right", children }: DropdownProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {trigger}
      </button>
      {open ? (
        <div
          className={cn(
            "absolute top-full z-40 mt-3 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl",
            align === "right" ? "right-0" : "left-0"
          )}
          role="menu"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

