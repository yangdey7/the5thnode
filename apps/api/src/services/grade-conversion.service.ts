export const gradeCountries = ["india", "canada", "australia"] as const;

export const gradeScales = [
  "india_10_point_cgpa",
  "india_4_point_gpa",
  "india_percentage",
  "canada_4_point_gpa",
  "canada_letter_grade",
  "canada_percentage",
  "australia_7_point_gpa",
  "australia_wam_percentage",
  "australia_percentage",
] as const;

export type GradeCountry = (typeof gradeCountries)[number];
export type GradeScale = (typeof gradeScales)[number];

export type GradeConversionInput = {
  country: GradeCountry;
  scale: GradeScale;
  value: string;
};

export type GradeConversionResult = {
  country: GradeCountry;
  scale: GradeScale;
  normalizedValue: string;
  convertedPercentage: number;
  conversionFormula: string;
};

const canadianLetterPercentages: Record<string, number> = {
  "A+": 95,
  A: 87,
  "A-": 82,
  "B+": 78,
  B: 75,
  "B-": 72,
  "C+": 68,
  C: 65,
  "C-": 62,
  D: 55,
  F: 40,
};

export function convertGradeToPercentage(
  input: GradeConversionInput,
): GradeConversionResult {
  assertScaleBelongsToCountry(input.country, input.scale);

  if (input.scale === "canada_letter_grade") {
    const letter = input.value.trim().toUpperCase();
    const convertedPercentage = canadianLetterPercentages[letter];

    if (convertedPercentage === undefined) {
      throw new Error(
        "Canadian letter grade must be one of A+, A, A-, B+, B, B-, C+, C, C-, D, or F",
      );
    }

    return {
      country: input.country,
      scale: input.scale,
      normalizedValue: letter,
      convertedPercentage,
      conversionFormula: `Canadian letter grade ${letter} mapped to ${convertedPercentage}% Bhutan percentage`,
    };
  }

  const numericValue = parseNumericGrade(input.value);
  const { min, max, formula, percentage } = convertNumericGrade(
    input.scale,
    numericValue,
  );

  if (numericValue < min || numericValue > max) {
    throw new Error(
      `Grade value for ${formatGradeScale(input.scale)} must be between ${min} and ${max}`,
    );
  }

  return {
    country: input.country,
    scale: input.scale,
    normalizedValue: String(numericValue),
    convertedPercentage: roundPercentage(percentage),
    conversionFormula: formula,
  };
}

export function formatGradeCountry(country: GradeCountry) {
  const labels: Record<GradeCountry, string> = {
    india: "India",
    canada: "Canada",
    australia: "Australia",
  };

  return labels[country];
}

export function formatGradeScale(scale: GradeScale) {
  const labels: Record<GradeScale, string> = {
    india_10_point_cgpa: "India 10-point CGPA",
    india_4_point_gpa: "India 4-point GPA",
    india_percentage: "India percentage",
    canada_4_point_gpa: "Canada 4-point GPA",
    canada_letter_grade: "Canada letter grade",
    canada_percentage: "Canada percentage",
    australia_7_point_gpa: "Australia 7-point GPA",
    australia_wam_percentage: "Australia WAM percentage",
    australia_percentage: "Australia percentage",
  };

  return labels[scale];
}

function assertScaleBelongsToCountry(country: GradeCountry, scale: GradeScale) {
  if (!scale.startsWith(`${country}_`)) {
    throw new Error(`${formatGradeScale(scale)} is not valid for ${formatGradeCountry(country)}`);
  }
}

function parseNumericGrade(value: string) {
  const numericValue = Number(value.trim().replace("%", "").replace(",", "."));

  if (!Number.isFinite(numericValue)) {
    throw new Error("Grade value must be a number for the selected scale");
  }

  return numericValue;
}

function convertNumericGrade(scale: GradeScale, value: number) {
  switch (scale) {
    case "india_10_point_cgpa":
      return {
        min: 0,
        max: 10,
        percentage: value * 9.5,
        formula: "Indian 10-point CGPA x 9.5 = Bhutan percentage",
      };
    case "india_4_point_gpa":
    case "canada_4_point_gpa":
      return {
        min: 0,
        max: 4,
        percentage: (value / 4) * 100,
        formula: "4-point GPA / 4 x 100 = Bhutan percentage",
      };
    case "australia_7_point_gpa":
      return {
        min: 0,
        max: 7,
        percentage: (value / 7) * 100,
        formula: "Australian 7-point GPA / 7 x 100 = Bhutan percentage",
      };
    case "india_percentage":
    case "canada_percentage":
    case "australia_percentage":
    case "australia_wam_percentage":
      return {
        min: 0,
        max: 100,
        percentage: value,
        formula: "Submitted percentage/WAM used as Bhutan percentage",
      };
    default:
      throw new Error("Unsupported grading scale");
  }
}

function roundPercentage(value: number) {
  return Math.round(value * 100) / 100;
}
