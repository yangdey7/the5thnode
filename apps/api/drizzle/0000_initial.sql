CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "user_role" AS ENUM ('candidate', 'institution', 'employer', 'admin');
CREATE TYPE "user_status" AS ENUM ('active', 'disabled');
CREATE TYPE "institution_status" AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE "credential_status" AS ENUM ('active', 'revoked', 'expired', 'reissued');
CREATE TYPE "job_status" AS ENUM ('active', 'closed');
CREATE TYPE "application_status" AS ENUM ('pending', 'reviewed', 'accepted', 'rejected');
CREATE TYPE "consent_status" AS ENUM ('pending', 'approved', 'rejected', 'expired', 'revoked');
CREATE TYPE "verification_result" AS ENUM ('valid', 'revoked', 'expired', 'not_found');

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "ndi_id" varchar(64) NOT NULL UNIQUE,
  "name" varchar(160) NOT NULL,
  "email" varchar(160),
  "phone" varchar(40),
  "role" "user_role" NOT NULL,
  "status" "user_status" DEFAULT 'active' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "institutions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "ndi_id" varchar(64) NOT NULL UNIQUE,
  "name" varchar(180) NOT NULL,
  "status" "institution_status" DEFAULT 'approved' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "resumes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "candidate_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "file_name" varchar(240) NOT NULL,
  "file_path" text NOT NULL,
  "mime_type" varchar(120) NOT NULL,
  "size" integer NOT NULL,
  "raw_text" text,
  "summary" text,
  "skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "credentials" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "candidate_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "institution_id" uuid NOT NULL REFERENCES "institutions"("id") ON DELETE RESTRICT,
  "issued_by_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "title" varchar(220) NOT NULL,
  "credential_type" varchar(80) NOT NULL,
  "course_name" varchar(220),
  "description" text,
  "grade" varchar(40),
  "gpa" numeric(4, 2),
  "status" "credential_status" DEFAULT 'active' NOT NULL,
  "hash" varchar(96) NOT NULL UNIQUE,
  "hash_input" jsonb NOT NULL,
  "qr_url" text NOT NULL,
  "verification_url" text NOT NULL,
  "issued_at" timestamp with time zone NOT NULL,
  "expires_at" timestamp with time zone,
  "revoked_at" timestamp with time zone,
  "revoked_reason" text,
  "reissued_from_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "jobs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "employer_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" varchar(180) NOT NULL,
  "company" varchar(180) NOT NULL,
  "location" varchar(160),
  "description" text NOT NULL,
  "required_skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "preferred_skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "min_gpa" numeric(4, 2),
  "status" "job_status" DEFAULT 'active' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "applications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "job_id" uuid NOT NULL REFERENCES "jobs"("id") ON DELETE CASCADE,
  "candidate_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "status" "application_status" DEFAULT 'pending' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX "applications_job_candidate_unique" ON "applications" ("job_id", "candidate_id");

CREATE TABLE "consent_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "employer_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "candidate_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "job_id" uuid NOT NULL REFERENCES "jobs"("id") ON DELETE CASCADE,
  "request_type" varchar(80) DEFAULT 'profile_access' NOT NULL,
  "message" text,
  "status" "consent_status" DEFAULT 'pending' NOT NULL,
  "requested_at" timestamp with time zone DEFAULT now() NOT NULL,
  "responded_at" timestamp with time zone,
  "revoked_at" timestamp with time zone,
  "expires_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "verification_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "credential_id" uuid,
  "hash" varchar(96),
  "result" "verification_result" NOT NULL,
  "ip_address" varchar(80),
  "user_agent" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
