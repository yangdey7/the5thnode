import type {
  ConsentStatus,
  CredentialStatus,
  InstitutionStatus,
  UserRole,
  VerificationResult,
} from "@drukcred/types";

export const roles = [
  "candidate",
  "institution",
  "employer",
  "admin",
] as const satisfies readonly UserRole[];

export const credentialStatuses = [
  "active",
  "revoked",
  "expired",
  "reissued",
] as const satisfies readonly CredentialStatus[];

export const consentStatuses = [
  "pending",
  "approved",
  "rejected",
  "expired",
  "revoked",
] as const satisfies readonly ConsentStatus[];

export const institutionStatuses = [
  "pending",
  "approved",
  "rejected",
] as const satisfies readonly InstitutionStatus[];

export const verificationResults = [
  "valid",
  "revoked",
  "expired",
  "not_found",
] as const satisfies readonly VerificationResult[];

export const demoUsers = [
  {
    ndiId: "NDI-CAND-001",
    name: "Karma Dorji",
    role: "candidate",
    email: "karma.dorji@example.bt",
    phone: "+975-17111111",
  },
  {
    ndiId: "NDI-INST-001",
    name: "Royal Thimphu College",
    role: "institution",
    email: "registrar@rtc.bt",
    phone: "+975-17222222",
  },
  {
    ndiId: "NDI-EMP-001",
    name: "Bhutan Tech Solutions",
    role: "employer",
    email: "hr@bhutantech.bt",
    phone: "+975-17333333",
  },
  {
    ndiId: "NDI-ADMIN-001",
    name: "System Admin",
    role: "admin",
    email: "admin@drukcred.bt",
    phone: null,
  },
] as const;

export const skillKeywords: Record<string, string[]> = {
  "API Design": ["api", "rest", "express", "endpoint", "openapi"],
  "Data Analysis": ["data analysis", "analytics", "excel", "python", "pandas"],
  Docker: ["docker", "container", "compose"],
  "Drizzle ORM": ["drizzle", "orm", "sql schema"],
  "Express.js": ["express", "express.js", "node api"],
  Git: ["git", "github", "version control"],
  "Next.js": ["next.js", "nextjs", "app router"],
  PostgreSQL: ["postgres", "postgresql", "sql"],
  React: ["react", "jsx", "tsx"],
  TailwindCSS: ["tailwind", "tailwindcss"],
  TypeScript: ["typescript", "ts"],
  "UI Design": ["ui", "ux", "figma", "wireframe"],
};

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const sortedEntries = Object.entries(value as Record<string, unknown>).sort(
    ([left], [right]) => left.localeCompare(right),
  );

  return `{${sortedEntries
    .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
    .join(",")}}`;
}

export function normalizeSkill(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}
