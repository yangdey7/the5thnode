ALTER TABLE "credentials"
  ALTER COLUMN "gpa" TYPE numeric(5, 2);

ALTER TABLE "jobs"
  ALTER COLUMN "min_gpa" TYPE numeric(5, 2);
