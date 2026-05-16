"use client";

import { useSearchParams } from "next/navigation";

export function useDashboardSection(defaultSection = "dashboard") {
  const searchParams = useSearchParams();

  return searchParams.get("section") ?? defaultSection;
}

