"use client";

import { useSearchParams } from "next/navigation";

export function useDashboardSection(defaultSection = "dashboard") {
  const searchParams = useSearchParams();
  const section = searchParams.get("section");
  const clientSection =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("section");

  return clientSection ?? section ?? defaultSection;
}

