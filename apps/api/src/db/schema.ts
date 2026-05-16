import {
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "candidate",
  "institution",
  "employer",
  "admin",
]);

export const userStatusEnum = pgEnum("user_status", ["active", "disabled"]);

export const institutionStatusEnum = pgEnum("institution_status", [
  "pending",
  "approved",
  "rejected",
]);

export const credentialStatusEnum = pgEnum("credential_status", [
  "active",
  "revoked",
  "expired",
  "reissued",
]);

export const jobStatusEnum = pgEnum("job_status", ["active", "closed"]);

export const applicationStatusEnum = pgEnum("application_status", [
  "pending",
  "reviewed",
  "accepted",
  "rejected",
]);

export const consentStatusEnum = pgEnum("consent_status", [
  "pending",
  "approved",
  "rejected",
  "expired",
  "revoked",
]);

export const verificationResultEnum = pgEnum("verification_result", [
  "valid",
  "revoked",
  "expired",
  "not_found",
]);

export const degreeRequestStatusEnum = pgEnum("degree_request_status", [
  "pending",
  "approved",
  "rejected",
]);

export const degreeRequestTypeEnum = pgEnum("degree_request_type", [
  "degree",
  "degree_conversion",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  ndiId: varchar("ndi_id", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 160 }),
  phone: varchar("phone", { length: 40 }),
  role: userRoleEnum("role").notNull(),
  status: userStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const institutions = pgTable("institutions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  ndiId: varchar("ndi_id", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 180 }).notNull(),
  status: institutionStatusEnum("status").notNull().default("approved"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const resumes = pgTable("resumes", {
  id: uuid("id").primaryKey().defaultRandom(),
  candidateId: uuid("candidate_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 240 }).notNull(),
  filePath: text("file_path").notNull(),
  mimeType: varchar("mime_type", { length: 120 }).notNull(),
  size: integer("size").notNull(),
  rawText: text("raw_text"),
  summary: text("summary"),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const credentials = pgTable("credentials", {
  id: uuid("id").primaryKey().defaultRandom(),
  candidateId: uuid("candidate_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  institutionId: uuid("institution_id")
    .notNull()
    .references(() => institutions.id, { onDelete: "restrict" }),
  issuedById: uuid("issued_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  title: varchar("title", { length: 220 }).notNull(),
  credentialType: varchar("credential_type", { length: 80 }).notNull(),
  courseName: varchar("course_name", { length: 220 }),
  description: text("description"),
  grade: varchar("grade", { length: 40 }),
  gpa: numeric("gpa", { precision: 5, scale: 2 }),
  status: credentialStatusEnum("status").notNull().default("active"),
  hash: varchar("hash", { length: 96 }).notNull().unique(),
  hashInput: jsonb("hash_input").$type<Record<string, unknown>>().notNull(),
  qrUrl: text("qr_url").notNull(),
  verificationUrl: text("verification_url").notNull(),
  issuedAt: timestamp("issued_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  revokedReason: text("revoked_reason"),
  reissuedFromId: uuid("reissued_from_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const degreeRequests = pgTable("degree_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  candidateId: uuid("candidate_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  institutionId: uuid("institution_id")
    .notNull()
    .references(() => institutions.id, { onDelete: "restrict" }),
  reviewedById: uuid("reviewed_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  requestType: degreeRequestTypeEnum("request_type").notNull(),
  programName: varchar("program_name", { length: 220 }).notNull(),
  sourceInstitution: varchar("source_institution", { length: 220 }),
  sourceDegreeTitle: varchar("source_degree_title", { length: 220 }),
  targetCredentialTitle: varchar("target_credential_title", {
    length: 220,
  }).notNull(),
  gradingCountry: varchar("grading_country", { length: 80 }),
  gradingScale: varchar("grading_scale", { length: 120 }),
  gradeValue: varchar("grade_value", { length: 40 }),
  convertedPercentage: numeric("converted_percentage", {
    precision: 5,
    scale: 2,
  }),
  conversionFormula: text("conversion_formula"),
  notes: text("notes"),
  status: degreeRequestStatusEnum("status").notNull().default("pending"),
  requestedAt: timestamp("requested_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  employerId: uuid("employer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  company: varchar("company", { length: 180 }).notNull(),
  location: varchar("location", { length: 160 }),
  description: text("description").notNull(),
  requiredSkills: jsonb("required_skills")
    .$type<string[]>()
    .notNull()
    .default([]),
  preferredSkills: jsonb("preferred_skills")
    .$type<string[]>()
    .notNull()
    .default([]),
  minGpa: numeric("min_gpa", { precision: 5, scale: 2 }),
  status: jobStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    candidateId: uuid("candidate_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: applicationStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    jobCandidateUnique: uniqueIndex("applications_job_candidate_unique").on(
      table.jobId,
      table.candidateId,
    ),
  }),
);

export const consentRequests = pgTable("consent_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  employerId: uuid("employer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  candidateId: uuid("candidate_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  jobId: uuid("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  requestType: varchar("request_type", { length: 80 })
    .notNull()
    .default("profile_access"),
  message: text("message"),
  status: consentStatusEnum("status").notNull().default("pending"),
  requestedAt: timestamp("requested_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  respondedAt: timestamp("responded_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const verificationLogs = pgTable("verification_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  credentialId: uuid("credential_id"),
  hash: varchar("hash", { length: 96 }),
  result: verificationResultEnum("result").notNull(),
  ipAddress: varchar("ip_address", { length: 80 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Institution = typeof institutions.$inferSelect;
export type Credential = typeof credentials.$inferSelect;
export type DegreeRequest = typeof degreeRequests.$inferSelect;
export type Job = typeof jobs.$inferSelect;
export type Resume = typeof resumes.$inferSelect;
export type ConsentRequest = typeof consentRequests.$inferSelect;
