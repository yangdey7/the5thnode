import { writeFile } from "node:fs/promises";
import multer from "multer";
import { desc, eq } from "drizzle-orm";
import { Router } from "express";

import { env } from "../../config/env";
import { db } from "../../db";
import { resumes } from "../../db/schema";
import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";
import {
  parseResumeBuffer,
  extractSkillsFromText,
  summarizeResume,
} from "../../services/resume.service";
import { hasApprovedConsent } from "../../services/verification.service";
import { buildSafeResumePath } from "../../utils/uploads";

export const resumesRouter = Router();

function toSkillObjects(skills: string[]) {
  return skills.map((name) => ({
    name,
    category: resolveSkillCategory(name),
    confidence: 90,
  }));
}

function resolveSkillCategory(skill: string) {
  const normalized = skill.toLowerCase();

  if (
    ["typescript", "react", "next.js", "express.js"].some((item) =>
      normalized.includes(item),
    )
  ) {
    return "programming";
  }

  if (["postgresql", "drizzle orm", "data analysis"].some((item) =>
    normalized.includes(item),
  )) {
    return "data";
  }

  if (["docker", "git"].some((item) => normalized.includes(item))) {
    return "tooling";
  }

  return "general";
}

function serializeResume(resume: typeof resumes.$inferSelect) {
  return {
    id: resume.id,
    candidateId: resume.candidateId,
    fileName: resume.fileName,
    mimeType: resume.mimeType,
    size: resume.size,
    summary: resume.summary,
    skills: resume.skills,
    extractedSkills: toSkillObjects(resume.skills),
    createdAt: resume.createdAt.toISOString(),
    updatedAt: resume.updatedAt.toISOString(),
  };
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_UPLOAD_BYTES,
  },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      callback(
        new ApiError(400, "Only PDF resumes are allowed", "invalid_file_type"),
      );
      return;
    }

    callback(null, true);
  },
});

resumesRouter.post(
  "/upload",
  authenticate,
  authorize("candidate"),
  upload.single("file"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const file = req.file;

    if (!file) {
      throw new ApiError(400, "Resume PDF is required", "resume_required");
    }

    const filePath = await buildSafeResumePath(file.originalname);
    await writeFile(filePath, file.buffer);

    const rawText = await parseResumeBuffer(file.buffer, file.originalname);
    const skills = extractSkillsFromText(rawText);
    const summary = summarizeResume(rawText);

    const [resume] = await db
      .insert(resumes)
      .values({
        candidateId: user.id,
        fileName: file.originalname,
        filePath,
        mimeType: file.mimetype,
        size: file.size,
        rawText,
        summary,
        skills,
      })
      .returning();

    const data = serializeResume(resume);
    res.status(201).json({ data, error: null, resume: data });
  }),
);

resumesRouter.get(
  "/me",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const candidateResumes = await db
      .select()
      .from(resumes)
      .where(eq(resumes.candidateId, user.id))
      .orderBy(desc(resumes.createdAt));

    const data = candidateResumes.map(serializeResume);
    res.json({ data, error: null, resumes: data });
  }),
);

resumesRouter.get(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const [resume] = await db
      .select()
      .from(resumes)
      .where(eq(resumes.id, req.params.id))
      .limit(1);

    if (!resume) {
      throw new ApiError(404, "Resume not found", "resume_not_found");
    }

    if (user.role === "candidate" && resume.candidateId !== user.id) {
      throw new ApiError(
        403,
        "Candidates can only view their own resumes",
        "forbidden",
      );
    }

    if (user.role === "employer") {
      const approved = await hasApprovedConsent({
        employerId: user.id,
        candidateId: resume.candidateId,
      });

      if (!approved) {
        throw new ApiError(
          403,
          "Candidate consent is required to view this resume",
          "consent_required",
        );
      }
    }

    const data = serializeResume(resume);
    res.json({ data, error: null, resume: data });
  }),
);
