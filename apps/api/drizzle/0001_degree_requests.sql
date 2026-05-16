CREATE TYPE "degree_request_status" AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE "degree_request_type" AS ENUM ('degree', 'degree_conversion');

CREATE TABLE "degree_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "candidate_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "institution_id" uuid NOT NULL REFERENCES "institutions"("id") ON DELETE RESTRICT,
  "reviewed_by_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "request_type" "degree_request_type" NOT NULL,
  "program_name" varchar(220) NOT NULL,
  "source_institution" varchar(220),
  "source_degree_title" varchar(220),
  "target_credential_title" varchar(220) NOT NULL,
  "notes" text,
  "status" "degree_request_status" DEFAULT 'pending' NOT NULL,
  "requested_at" timestamp with time zone DEFAULT now() NOT NULL,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX "degree_requests_candidate_id_idx" ON "degree_requests" ("candidate_id");
CREATE INDEX "degree_requests_institution_id_status_idx" ON "degree_requests" ("institution_id", "status");
