import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  GraduationCap,
  ShieldCheck,
  type LucideIcon
} from "lucide-react";

import type { Role, User } from "@/types";

export const roleLabels: Record<Role, string> = {
  candidate: "Candidate",
  institution: "Institution",
  employer: "Employer",
  admin: "Admin"
};

export const roleIcons: Record<Role, LucideIcon> = {
  candidate: GraduationCap,
  institution: Building2,
  employer: BriefcaseBusiness,
  admin: ShieldCheck
};

export const demoUsers: Record<Role, User> = {
  candidate: {
    id: "dc-candidate-001",
    name: "Karma Dorji",
    email: "karma.dorji@drukcred.bt",
    role: "candidate",
    organization: "Verified Candidate"
  },
  institution: {
    id: "dc-institution-001",
    name: "Sonam Choden",
    email: "registrar@rtc.bt",
    role: "institution",
    organization: "Royal Thimphu College"
  },
  employer: {
    id: "dc-employer-001",
    name: "Pema Wangchuk",
    email: "talent@drukjobs.bt",
    role: "employer",
    organization: "Druk Talent Partners"
  },
  admin: {
    id: "dc-admin-001",
    name: "Platform Admin",
    email: "admin@drukcred.bt",
    role: "admin",
    organization: "DrukCred Trust Office"
  }
};

export const roleOptions = Object.keys(roleLabels).map((role) => ({
  role: role as Role,
  label: roleLabels[role as Role],
  icon: roleIcons[role as Role]
}));

export const brandMarkIcon = BadgeCheck;
