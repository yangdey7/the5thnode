import QRCode from "qrcode";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { demoUsers } from "@drukcred/shared";

import { env } from "../config/env";
import {
  applications,
  credentials,
  institutions,
  jobs,
  resumes,
  users,
} from "./schema";
import {
  buildCredentialHashInput,
  createSalt,
  hashCredentialInput,
} from "../services/hash.service";
import { buildVerificationUrl } from "../services/verification.service";
import { db, pool } from ".";

async function upsertDemoUsers() {
  const result = new Map<string, typeof users.$inferSelect>();

  for (const demoUser of demoUsers) {
    const [user] = await db
      .insert(users)
      .values({
        ndiId: demoUser.ndiId,
        name: demoUser.name,
        role: demoUser.role,
        email: demoUser.email,
        phone: demoUser.phone,
        status: "active",
      })
      .onConflictDoUpdate({
        target: users.ndiId,
        set: {
          name: demoUser.name,
          role: demoUser.role,
          email: demoUser.email,
          phone: demoUser.phone,
          status: "active",
          updatedAt: new Date(),
        },
      })
      .returning();

    result.set(demoUser.ndiId, user);
  }

  return result;
}

async function seed() {
  const userByNdi = await upsertDemoUsers();
  const candidate = userByNdi.get("NDI-CAND-001");
  const institutionUser = userByNdi.get("NDI-INST-001");
  const employer = userByNdi.get("NDI-EMP-001");

  if (!candidate || !institutionUser || !employer) {
    throw new Error("Missing demo users after seed");
  }

  const [institution] = await db
    .insert(institutions)
    .values({
      userId: institutionUser.id,
      ndiId: institutionUser.ndiId,
      name: institutionUser.name,
      status: "approved",
    })
    .onConflictDoUpdate({
      target: institutions.ndiId,
      set: {
        userId: institutionUser.id,
        name: institutionUser.name,
        status: "approved",
        updatedAt: new Date(),
      },
    })
    .returning();

  const [existingResume] = await db
    .select()
    .from(resumes)
    .where(eq(resumes.candidateId, candidate.id))
    .limit(1);

  if (!existingResume) {
    await db.insert(resumes).values({
      candidateId: candidate.id,
      fileName: "karma-dorji-demo-resume.pdf",
      filePath: "uploads/resumes/karma-dorji-demo-resume.pdf",
      mimeType: "application/pdf",
      size: 128000,
      rawText:
        "Karma Dorji is a Computer Science graduate skilled in TypeScript, React, Next.js, Express.js, PostgreSQL, Docker, Git, and Data Analysis.",
      summary:
        "Computer Science graduate skilled in TypeScript, React, Next.js, Express.js, PostgreSQL, Docker, Git, and Data Analysis.",
      skills: [
        "Data Analysis",
        "Docker",
        "Express.js",
        "Git",
        "Next.js",
        "PostgreSQL",
        "React",
        "TypeScript",
      ],
    });
  }

  await seedJobs(employer.id);
  await seedCredential(candidate, institution, institutionUser.id);
}

async function seedJobs(employerId: string) {
  const existingJobs = await db
    .select()
    .from(jobs)
    .where(eq(jobs.employerId, employerId));

  if (!existingJobs.some((job) => job.title === "Frontend Developer")) {
    await db.insert(jobs).values({
      employerId,
      title: "Frontend Developer",
      company: "Bhutan Tech Solutions",
      location: "Thimphu, Bhutan",
      description:
        "Build polished government-tech dashboards with Next.js, TypeScript, React, and TailwindCSS.",
      requiredSkills: ["TypeScript", "React", "Next.js"],
      preferredSkills: ["TailwindCSS", "Git", "UI Design"],
      minGpa: "3.00",
    });
  }

  if (!existingJobs.some((job) => job.title === "Data Analyst Intern")) {
    await db.insert(jobs).values({
      employerId,
      title: "Data Analyst Intern",
      company: "Bhutan Tech Solutions",
      location: "Thimphu, Bhutan",
      description:
        "Support reporting and analysis with SQL, PostgreSQL, Excel, and Python data workflows.",
      requiredSkills: ["Data Analysis", "PostgreSQL"],
      preferredSkills: ["Git", "Docker"],
      minGpa: "2.80",
    });
  }

  const [frontendJob] = await db
    .select()
    .from(jobs)
    .where(eq(jobs.title, "Frontend Developer"))
    .limit(1);

  if (frontendJob) {
    const [existingApplication] = await db
      .select()
      .from(applications)
      .where(eq(applications.jobId, frontendJob.id))
      .limit(1);

    if (!existingApplication) {
      const [candidate] = await db
        .select()
        .from(users)
        .where(eq(users.ndiId, "NDI-CAND-001"))
        .limit(1);

      if (candidate) {
        await db.insert(applications).values({
          jobId: frontendJob.id,
          candidateId: candidate.id,
          status: "pending",
        });
      }
    }
  }
}

async function seedCredential(
  candidate: typeof users.$inferSelect,
  institution: typeof institutions.$inferSelect,
  issuedById: string,
) {
  const [existingCredential] = await db
    .select()
    .from(credentials)
    .where(eq(credentials.title, "Bachelor of Computer Science"))
    .limit(1);

  if (existingCredential) {
    return;
  }

  const credentialId = randomUUID();
  const createdAt = new Date();
  const issuedAt = new Date("2026-05-15T00:00:00.000Z");
  const verificationUrl = buildVerificationUrl(credentialId);
  const hashInput = buildCredentialHashInput({
    credentialId,
    candidateId: candidate.id,
    candidateNdiId: candidate.ndiId,
    institutionId: institution.id,
    title: "Bachelor of Computer Science",
    credentialType: "degree",
    issuedAt: issuedAt.toISOString(),
    createdAt: createdAt.toISOString(),
    salt: createSalt(),
  });
  const hash = hashCredentialInput(hashInput);
  const qrUrl = await QRCode.toDataURL(verificationUrl);

  await db.insert(credentials).values({
    id: credentialId,
    candidateId: candidate.id,
    institutionId: institution.id,
    issuedById,
    title: "Bachelor of Computer Science",
    credentialType: "degree",
    courseName: "Computer Science",
    description:
      "Four-year undergraduate degree issued by Royal Thimphu College.",
    grade: "A",
    gpa: "3.72",
    status: "active",
    hash,
    hashInput: { ...hashInput },
    qrUrl,
    verificationUrl,
    issuedAt,
    createdAt,
    updatedAt: createdAt,
  });
}

seed()
  .then(async () => {
    await pool.end();
    console.log(`Seed complete for ${env.DATABASE_URL}`);
  })
  .catch(async (error) => {
    await pool.end();
    console.error(error);
    process.exit(1);
  });
