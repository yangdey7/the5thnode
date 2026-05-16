"use client";

import {
  BadgeCheck,
  BrainCircuit,
  BriefcaseBusiness,
  FileUp,
  LockKeyhole,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";

import {
  DashboardSection,
  ProgressBar,
  ProgressRing,
} from "@/features/dashboard/components/dashboard-section";
import { candidateMock } from "@/features/dashboard/data/day2-mock-data";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { getNavItem } from "@/constants/navigation";
import { useDashboardSection } from "@/hooks/use-dashboard-section";

export function CandidateDashboard() {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("candidate", activeSlug);
  const [handledRequests, setHandledRequests] = useState<
    Record<string, "approved" | "rejected">
  >({});
  const pendingRequests = candidateMock.requests.filter(
    (request) => !handledRequests[request.employer],
  );

  return (
    <div className="grid gap-6">
      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden">
          <CardContent className="grid gap-6 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <Badge variant="outline" className="bg-white text-primary">
                {navItem.label}
              </Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
                {candidateMock.profile.name}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {candidateMock.profile.role} based in{" "}
                {candidateMock.profile.location}. AI-ready profile with verified
                credentials and candidate-controlled sharing.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Badge variant="verified" className="gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {candidateMock.profile.verification}
                </Badge>
                <Badge variant="outline" className="gap-1.5">
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  {candidateMock.profile.resumeStatus}
                </Badge>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button>
                  <FileUp className="mr-2 h-4 w-4" aria-hidden="true" />
                  Upload Resume
                </Button>
                <Button variant="outline">
                  <BadgeCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                  View Credentials
                </Button>
                <Button variant="secondary">
                  <LockKeyhole className="mr-2 h-4 w-4" aria-hidden="true" />
                  Manage Consent
                </Button>
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <ProgressRing
                value={candidateMock.profile.completion}
                label="Profile completion"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trust Snapshot</CardTitle>
            <CardDescription>
              Personal readiness signals for employers.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {[
              ["Credential strength", 92],
              ["Resume clarity", 86],
              ["Consent readiness", 78],
            ].map(([label, value]) => (
              <ProgressBar
                key={label}
                label={String(label)}
                value={Number(value)}
              />
            ))}
          </CardContent>
        </Card>
      </section>

      <DashboardSection
        eyebrow="Credential portfolio"
        title="Verified Credentials"
        description="Modern credential cards with QR verification status, lifecycle chips, and clear issuer context."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {candidateMock.credentials.map((credential) => (
            <Card
              key={credential.title}
              className="group transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10"
            >
              <CardContent className="grid h-full gap-5 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-slate-950">
                      {credential.title}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      {credential.institution}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#5ED8A5]/30 bg-[#5ED8A5]/10 text-[#5ED8A5] shadow-sm">
                    <QrCode className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Issued</span>
                    <span className="font-medium text-slate-900">
                      {credential.issued}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Expires</span>
                    <span className="font-medium text-slate-900">
                      {credential.expires}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StatusBadge status={credential.status} />
                  <Badge variant="verified" className="gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {credential.qr}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </DashboardSection>

      <DashboardSection
        eyebrow="AI matching"
        title="Recommended Jobs"
        description="Mock AI recommendations based on parsed resume skills, verified credentials, and compatibility signals."
      >
        <div className="grid gap-4 xl:grid-cols-3">
          {candidateMock.matches.map((match) => (
            <Card
              key={match.title}
              className="transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <CardContent className="grid gap-5 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-slate-950">
                      {match.title}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {match.employer}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 px-3 py-2 text-center">
                    <p className="text-xl font-bold text-primary">
                      {match.match}%
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      match
                    </p>
                  </div>
                </div>
                <ProgressBar value={match.match} />
                <div className="flex flex-wrap gap-2">
                  {match.skills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                </div>
                <div className="grid gap-2">
                  {match.indicators.map((indicator) => (
                    <div
                      key={indicator}
                      className="flex items-center gap-2 text-sm text-slate-600"
                    >
                      <BrainCircuit
                        className="h-4 w-4 text-primary"
                        aria-hidden="true"
                      />
                      {indicator}
                    </div>
                  ))}
                </div>
                <Button variant="outline">
                  <BriefcaseBusiness
                    className="mr-2 h-4 w-4"
                    aria-hidden="true"
                  />
                  View Job
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </DashboardSection>

      <DashboardSection
        eyebrow="Privacy control"
        title="Employer Requests"
        description="Consent-first access requests keep identity sharing explicit and candidate-controlled."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {pendingRequests.length > 0 ? (
            pendingRequests.map((request) => (
              <Card key={request.employer}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-primary">
                      <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-950">
                            {request.employer}
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            {request.time}
                          </p>
                        </div>
                        <StatusBadge status="pending" />
                      </div>
                      <p className="mt-4 text-sm leading-6 text-slate-600">
                        {request.requested}
                      </p>
                      <p className="mt-3 text-[13px] leading-5 text-slate-500">
                        Approving reveals only the listed fields. You can revoke
                        access from consent settings.
                      </p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Button
                          size="sm"
                          onClick={() =>
                            setHandledRequests((prev) => ({
                              ...prev,
                              [request.employer]: "approved",
                            }))
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setHandledRequests((prev) => ({
                              ...prev,
                              [request.employer]: "rejected",
                            }))
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="lg:col-span-2">
              <EmptyState
                icon={LockKeyhole}
                title="No pending employer requests"
                description="Approved and rejected requests move into consent history. New access requests will appear here for review."
                actionLabel="Restore Demo Requests"
                onAction={() => setHandledRequests({})}
              />
            </div>
          )}
        </div>
      </DashboardSection>
    </div>
  );
}
