"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DemoConsentStatus = "pending" | "approved" | "rejected";

export type DemoConsentRequest = {
  id: string;
  candidateCode: string;
  employerName: string;
  requested: string;
  reason: string;
  time: string;
  status: DemoConsentStatus;
};

type ConsentState = {
  requests: DemoConsentRequest[];
  requestAccess: (input: Omit<DemoConsentRequest, "id" | "status" | "time">) => void;
  approveRequest: (id: string) => void;
  rejectRequest: (id: string) => void;
  restoreDemoRequests: () => void;
};

const demoRequests: DemoConsentRequest[] = [
  {
    id: "demo-druk-talent",
    candidateCode: "CAND-8F21",
    employerName: "Druk Talent Partners",
    requested: "Resume, verified credentials, contact details",
    reason: "Shortlist review for a frontend engineering role.",
    time: "12 min ago",
    status: "pending",
  },
  {
    id: "demo-bhutan-tech",
    candidateCode: "CAND-65D2",
    employerName: "Bhutan Tech Solutions",
    requested: "Credential portfolio and skill profile",
    reason: "Credential fit check before interview scheduling.",
    time: "1 hour ago",
    status: "pending",
  },
];

export const useConsentStore = create<ConsentState>()(
  persist(
    (set) => ({
      requests: demoRequests,
      requestAccess: (input) =>
        set((state) => {
          const existing = state.requests.find((request) => request.candidateCode === input.candidateCode);

          if (existing) {
            return {
              requests: state.requests.map((request) =>
                request.candidateCode === input.candidateCode
                  ? { ...request, ...input, status: "pending", time: "Just now" }
                  : request,
              ),
            };
          }

          return {
            requests: [
              {
                ...input,
                id: `consent-${input.candidateCode}-${Date.now()}`,
                status: "pending",
                time: "Just now",
              },
              ...state.requests,
            ],
          };
        }),
      approveRequest: (id) =>
        set((state) => ({
          requests: state.requests.map((request) =>
            request.id === id ? { ...request, status: "approved", time: "Approved just now" } : request,
          ),
        })),
      rejectRequest: (id) =>
        set((state) => ({
          requests: state.requests.map((request) =>
            request.id === id ? { ...request, status: "rejected", time: "Rejected just now" } : request,
          ),
        })),
      restoreDemoRequests: () => set({ requests: demoRequests }),
    }),
    {
      name: "drukcred-demo-consent",
    },
  ),
);
