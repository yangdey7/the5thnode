import pdfParse from "pdf-parse";

import { normalizeSkill, skillKeywords } from "@drukcred/shared";

export async function parseResumeBuffer(buffer: Buffer, originalName: string) {
  try {
    const parsed = await pdfParse(buffer);
    const text = parsed.text.trim();

    if (text.length > 0) {
      return text;
    }
  } catch {
    // PDF parsing is best-effort for the MVP. Skill extraction still falls back.
  }

  return originalName.replace(/[-_.]/g, " ");
}

export function extractSkillsFromText(text: string) {
  const normalizedText = text.toLowerCase();
  const matches = new Set<string>();

  for (const [skill, keywords] of Object.entries(skillKeywords)) {
    if (
      keywords.some((keyword) => normalizedText.includes(keyword.toLowerCase()))
    ) {
      matches.add(normalizeSkill(skill));
    }
  }

  return [...matches].sort((left, right) => left.localeCompare(right));
}

export function summarizeResume(text: string) {
  const compact = text.replace(/\s+/g, " ").trim();

  if (compact.length <= 280) {
    return (
      compact || "Resume uploaded. Summary could not be extracted from the PDF."
    );
  }

  return `${compact.slice(0, 277).trim()}...`;
}
