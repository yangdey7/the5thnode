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
    id: "demo-candidate",
    ndiId: "NDI-CAND-001",
    name: "Karma Dorji",
    email: "karma.dorji@example.bt",
    phone: "+975-17111111",
    role: "candidate",
    status: "active",
    organization: "Verified Candidate"
  },
  institution: {
    id: "demo-institution",
    ndiId: "NDI-INST-001",
    name: "Royal Thimphu College",
    email: "registrar@rtc.bt",
    phone: "+975-17222222",
    role: "institution",
    status: "active",
    organization: "Royal Thimphu College"
  },
  employer: {
    id: "demo-employer",
    ndiId: "NDI-EMP-001",
    name: "Bhutan Tech Solutions",
    email: "hr@bhutantech.bt",
    phone: "+975-17333333",
    role: "employer",
    status: "active",
    organization: "Bhutan Tech Solutions"
  },
  admin: {
    id: "demo-admin",
    ndiId: "NDI-ADMIN-001",
    name: "System Admin",
    email: "admin@drukcred.bt",
    phone: null,
    role: "admin",
    status: "active",
    organization: "DrukCred Trust Office"
  }
};

export const roleOptions = Object.keys(roleLabels).map((role) => ({
  role: role as Role,
  label: roleLabels[role as Role],
  icon: roleIcons[role as Role]
}));

export const brandMarkIcon = BadgeCheck;
