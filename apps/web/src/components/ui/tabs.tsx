"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type Tab = {
  value: string;
  label: string;
};

type TabsProps = {
  tabs: Tab[];
  defaultValue?: string;
  onChange?: (value: string) => void;
};

export function Tabs({ tabs, defaultValue, onChange }: TabsProps) {
  const [active, setActive] = React.useState(defaultValue ?? tabs[0]?.value);

  function selectTab(value: string) {
    setActive(value);
    onChange?.(value);
  }

  return (
    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={active === tab.value}
          onClick={() => selectTab(tab.value)}
          className={cn(
            "rounded-lg px-3 py-2 text-sm font-medium text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
            active === tab.value && "bg-primary text-white shadow-sm"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
