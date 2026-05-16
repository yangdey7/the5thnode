import type { GradeCountry, GradeScale } from "@/types";

export type GradeConversionPreview = {
  country: GradeCountry;
  scale: GradeScale;
  normalizedValue: string;
  convertedPercentage: number;
  conversionFormula: string;
};

export const gradeCountryOptions: Array<{
  label: string;
  value: GradeCountry;
}> = [
  { label: "India", value: "india" },
  { label: "Canada", value: "canada" },
  { label: "Australia", value: "australia" },
];

export const gradeScaleOptionsByCountry: Record<
  GradeCountry,
  Array<{ label: string; value: GradeScale }>
> = {
  india: [
    { label: "10-point CGPA", value: "india_10_point_cgpa" },
    { label: "4-point GPA", value: "india_4_point_gpa" },
    { label: "Percentage", value: "india_percentage" },
  ],
  canada: [
    { label: "4-point GPA", value: "canada_4_point_gpa" },
    { label: "Letter grade", value: "canada_letter_grade" },
    { label: "Percentage", value: "canada_percentage" },
  ],
  australia: [
    { label: "7-point GPA", value: "australia_7_point_gpa" },
    { label: "WAM percentage", value: "australia_wam_percentage" },
    { label: "Percentage", value: "australia_percentage" },
  ],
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

export function convertGradeToPercentagePreview(input: {
  country: GradeCountry;
  scale: GradeScale;
  value: string;
}): GradeConversionPreview | null {
  const trimmedValue = input.value.trim();

  if (!trimmedValue || !input.scale.startsWith(`${input.country}_`)) {
    return null;
  }

  if (input.scale === "canada_letter_grade") {
    const letter = trimmedValue.toUpperCase();
    const convertedPercentage = canadianLetterPercentages[letter];

    if (convertedPercentage === undefined) {
      return null;
    }

    return {
      country: input.country,
      scale: input.scale,
      normalizedValue: letter,
      convertedPercentage,
      conversionFormula: `Canadian letter grade ${letter} mapped to ${convertedPercentage}% Bhutan percentage`,
    };
  }

  const value = Number(trimmedValue.replace("%", "").replace(",", "."));

  if (!Number.isFinite(value)) {
    return null;
  }

  const numericConversion = convertNumericGrade(input.scale, value);

  if (!numericConversion) {
    return null;
  }

  if (value < numericConversion.min || value > numericConversion.max) {
    return null;
  }

  return {
    country: input.country,
    scale: input.scale,
    normalizedValue: String(value),
    convertedPercentage: Math.round(numericConversion.percentage * 100) / 100,
    conversionFormula: numericConversion.formula,
  };
}

export function formatGradeCountry(country: GradeCountry | null) {
  return gradeCountryOptions.find((option) => option.value === country)?.label;
}

export function formatGradeScale(scale: GradeScale | null) {
  return Object.values(gradeScaleOptionsByCountry)
    .flat()
    .find((option) => option.value === scale)?.label;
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
      return null;
  }
}
