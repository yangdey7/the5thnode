import {
  BriefcaseBusiness,
  Building2,
  GraduationCap,
  ShieldCheck,
  type LucideIcon
} from "lucide-react";

import type { Role } from "@/types";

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

export const roleOptions = Object.keys(roleLabels).map((role) => ({
  role: role as Role,
  label: roleLabels[role as Role],
  icon: roleIcons[role as Role]
}));

