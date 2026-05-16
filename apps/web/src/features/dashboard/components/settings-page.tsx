"use client";

import { Bell, ShieldCheck, UserRound } from "lucide-react";

import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DashboardSection } from "@/features/dashboard/components/dashboard-section";
import { useAuthStore } from "@/features/auth/store";

function formatRole(value: string | undefined) {
  if (!value) {
    return "User";
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function DashboardSettingsPage() {
  const user = useAuthStore((state) => state.user);
  const roleLabel = formatRole(user?.role);

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge variant="outline" className="bg-white text-primary">
          Settings
        </Badge>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
          {roleLabel} Settings
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Shared account preferences view for profile details, notifications,
          and access controls.
        </p>
      </section>

      <DashboardSection
        eyebrow="Account"
        title="Profile Details"
        description="These settings are placeholders for the connected account management flow."
      >
        <Card>
          <CardContent className="grid gap-5 p-6 lg:grid-cols-2">
            <div>
              <label className="text-[13px] font-medium text-slate-600">
                Name
              </label>
              <Input className="mt-2" value={user?.name ?? ""} readOnly disabled />
            </div>
            <div>
              <label className="text-[13px] font-medium text-slate-600">
                Email
              </label>
              <Input className="mt-2" value={user?.email ?? ""} readOnly disabled />
            </div>
            <div>
              <label className="text-[13px] font-medium text-slate-600">
                NDI ID
              </label>
              <Input className="mt-2" value={user?.ndiId ?? ""} readOnly disabled />
            </div>
            <div>
              <label className="text-[13px] font-medium text-slate-600">
                Role
              </label>
              <Input className="mt-2" value={roleLabel} readOnly disabled />
            </div>
          </CardContent>
        </Card>
      </DashboardSection>

      <section className="grid gap-4 lg:grid-cols-3">
        {[
          {
            title: "Notifications",
            description: "Email alerts for requests, approvals, and credential updates.",
            icon: Bell,
            status: "Enabled",
          },
          {
            title: "Access Control",
            description: "NDI-based sign-in and role permissions are managed centrally.",
            icon: ShieldCheck,
            status: "Managed",
          },
          {
            title: "Profile Visibility",
            description: "Role-specific profile visibility settings will be configured here.",
            icon: UserRound,
            status: "Default",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.title}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <StatusBadge status="active" label={item.status} />
                </div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" variant="outline" disabled>
                  Configure
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
