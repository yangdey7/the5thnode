ALTER TABLE "degree_requests"
  ADD COLUMN "grading_country" varchar(80),
  ADD COLUMN "grading_scale" varchar(120),
  ADD COLUMN "grade_value" varchar(40),
  ADD COLUMN "converted_percentage" numeric(5, 2),
  ADD COLUMN "conversion_formula" text;
