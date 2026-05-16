import { ChevronRight, Home } from "lucide-react";

type BreadcrumbsProps = {
  roleLabel: string;
  current: string;
};

export function Breadcrumbs({ roleLabel, current }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-[13px] text-slate-500 sm:flex">
      <Home className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Workspace</span>
      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{roleLabel}</span>
      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="font-medium text-slate-700">{current}</span>
    </nav>
  );
}

