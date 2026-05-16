"use client";

import {
  BriefcaseBusiness,
  CheckCircle2,
  LockKeyhole,
  Plus,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { getNavItem } from "@/constants/navigation";
import {
  DashboardSection,
  InsightCard,
  ProgressBar,
} from "@/features/dashboard/components/dashboard-section";
import { employerMock } from "@/features/dashboard/data/day2-mock-data";
import { useDashboardSection } from "@/hooks/use-dashboard-section";

export function EmployerDashboard() {
  const activeSlug = useDashboardSection();
  const navItem = getNavItem("employer", activeSlug);
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(
    null,
  );
  const [requestedCandidates, setRequestedCandidates] = useState<
    Record<string, boolean>
  >({});
  const [skills, setSkills] = useState(["React", "TypeScript", "Next.js"]);
  const modalCandidate = employerMock.candidates.find(
    (candidate) => candidate.code === selectedCandidate,
  );
  const modalIsRevealed = Boolean(modalCandidate?.revealed);
  const modalCandidateName =
    modalCandidate && "name" in modalCandidate
      ? modalCandidate.name
      : modalCandidate?.code;

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge variant="outline" className="bg-white text-primary">
          {navItem.label}
        </Badge>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
          AI Recruitment Workspace
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Secure hiring tools with anonymized candidate discovery, credential
          verification, and candidate-controlled profile access.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <InsightCard
          label="Recommended candidates"
          value="18"
          detail="Ranked by AI match fit"
          icon={Users}
        />
        <InsightCard
          label="Open job posts"
          value="5"
          detail="Hiring workflows in progress"
          icon={BriefcaseBusiness}
        />
        <InsightCard
          label="Access requests"
          value="7"
          detail="Consent-controlled profile views"
          icon={LockKeyhole}
          tone="gold"
        />
      </section>

      <DashboardSection
        eyebrow="AI recommendations"
        title="Recommended Candidates"
        description="Identity remains hidden until consent is approved. Employers can evaluate skills and credentials without exposing personal data."
      >
        <div className="grid gap-4 xl:grid-cols-3">
          {employerMock.candidates.map((candidate) => {
            const requestSent = requestedCandidates[candidate.code];

            return (
              <Card
                key={candidate.code}
                className="relative overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <CardContent className="grid gap-5 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-lg font-semibold text-slate-950">
                        {candidate.revealed ? candidate.name : candidate.code}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {candidate.experience} - {candidate.credentials}{" "}
                        credentials
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-100 px-3 py-2 text-center">
                      <p className="text-xl font-bold text-primary">
                        {candidate.match}%
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        match
                      </p>
                    </div>
                  </div>

                  {!candidate.revealed ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <LockKeyhole
                          className="h-4 w-4 text-primary"
                          aria-hidden="true"
                        />
                        Identity protected
                      </div>
                      <div className="mt-3 space-y-2 blur-[3px]">
                        <div className="h-4 w-36 rounded bg-slate-300" />
                        <div className="h-4 w-48 rounded bg-slate-200" />
                      </div>
                      {requestSent ? (
                        <div className="mt-4 rounded-xl border border-brand-gold/30 bg-brand-gold/10 p-3 text-[13px] font-medium text-slate-700">
                          Access request sent. Waiting for candidate consent
                          approval.
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-primary/20 bg-slate-50 p-4">
                      <p className="text-sm font-semibold text-slate-950">
                        Consent approved
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Full profile can be viewed securely.
                      </p>
                    </div>
                  )}

                  <ProgressBar value={candidate.match} label="Compatibility" />

                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <Badge key={skill} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                  </div>

                  <Button
                    variant={
                      candidate.revealed || requestSent ? "outline" : "default"
                    }
                    disabled={requestSent}
                    onClick={() => setSelectedCandidate(candidate.code)}
                  >
                    <ShieldCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                    {requestSent
                      ? "Awaiting Consent"
                      : candidate.revealed
                        ? "View Profile"
                        : "Request Access"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </DashboardSection>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <DashboardSection
          eyebrow="Job posts"
          title="Create Job"
          description="Modern SaaS form foundation for job posting and AI matching inputs."
        >
          <Card>
            <CardContent className="grid gap-4 p-6">
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Job title
                </label>
                <Input className="mt-2" defaultValue="Frontend Developer" />
              </div>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Description
                </label>
                <Textarea
                  className="mt-2"
                  defaultValue="Build polished government-tech dashboards with React, TypeScript, and TailwindCSS."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Salary range
                  </label>
                  <Input className="mt-2" defaultValue="BTN 45,000 - 70,000" />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-600">
                    Employment type
                  </label>
                  <Input className="mt-2" defaultValue="Full-time" />
                </div>
              </div>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Required skills
                </label>
                <div className="mt-2 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
                  {skills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setSkills((current) =>
                        [...current, "UI Design"].filter(
                          (item, index, list) => list.indexOf(item) === index,
                        ),
                      )
                    }
                    className="inline-flex items-center rounded-full border border-primary/20 px-3 py-1 text-xs font-semibold text-primary"
                  >
                    <Plus className="mr-1 h-3 w-3" aria-hidden="true" />
                    Add skill
                  </button>
                </div>
              </div>
              <Button>
                <BriefcaseBusiness
                  className="mr-2 h-4 w-4"
                  aria-hidden="true"
                />
                Save Job Draft
              </Button>
            </CardContent>
          </Card>
        </DashboardSection>

        <DashboardSection
          eyebrow="Verification"
          title="Credential Verification"
          description="Trust scoring table for candidate credential checks."
        >
          <Card>
            <CardHeader>
              <CardTitle>Verification Queue</CardTitle>
              <CardDescription>
                Mock credential verification status by candidate.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Trust score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employerMock.verifications.map((verification) => (
                    <TableRow
                      key={`${verification.candidate}-${verification.credential}`}
                    >
                      <TableCell>
                        <p className="font-medium text-slate-900">
                          {verification.candidate}
                        </p>
                        <p className="text-[13px] text-slate-500">
                          {verification.credential}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={verification.status} />
                      </TableCell>
                      <TableCell>{verification.date}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-950">
                            {verification.score}
                          </span>
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${verification.score}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </DashboardSection>
      </section>

      <Modal
        open={Boolean(selectedCandidate)}
        title={
          modalIsRevealed
            ? "Approved Candidate Profile"
            : "Secure Access Request"
        }
        onClose={() => setSelectedCandidate(null)}
      >
        <div className="grid gap-5">
          <div className="rounded-2xl border border-primary/20 bg-slate-50 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 text-primary"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-slate-950">
                  {modalIsRevealed
                    ? "Consent approved"
                    : "Candidate-controlled sharing"}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {modalIsRevealed
                    ? "This candidate has already approved profile access for the hiring workflow."
                    : "This request asks the candidate to approve profile visibility. Identity and contact details remain hidden until consent is granted."}
                </p>
              </div>
            </div>
          </div>
          {modalIsRevealed ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-950">
                {modalCandidateName}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {modalCandidate?.experience} experience with{" "}
                {modalCandidate?.credentials} verified credentials.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="text-[13px] font-medium text-slate-600">
                  Reason for request
                </label>
                <Textarea
                  className="mt-2"
                  defaultValue={`Requesting profile access for ${selectedCandidate ?? "candidate"} after strong AI match and verified credential fit.`}
                />
              </div>
              <Button
                onClick={() => {
                  if (selectedCandidate) {
                    setRequestedCandidates((current) => ({
                      ...current,
                      [selectedCandidate]: true,
                    }));
                  }

                  setSelectedCandidate(null);
                }}
              >
                <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                Send Access Request
              </Button>
            </>
          )}
          <div className="flex items-center gap-2 text-[13px] text-slate-500">
            <CheckCircle2
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
            {modalIsRevealed
              ? "Profile access is audit logged."
              : "Request will be logged for audit and candidate review."}
          </div>
        </div>
      </Modal>
    </div>
  );
}
