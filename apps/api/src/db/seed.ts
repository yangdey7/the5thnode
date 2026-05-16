import QRCode from "qrcode";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { demoUsers } from "@drukcred/shared";

import { env } from "../config/env";
import {
  applications,
  consentRequests,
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
import { verificationQrCodeOptions } from "../utils/verification-qr";
import { db, pool } from ".";

const academicCertificateAttributes = [
  "Issuer Name",
  "Student ID",
  "Student Name",
  "Title of Award",
  "College Name",
];

const employmentRecordAttributes = [
  "Employment ID",
  "Position",
  "Grade",
  "Employment Type",
  "Start Date",
  "End Date",
  "Employer",
  "Salary",
];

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
  const candidate = userByNdi.get("1234");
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

  const [employmentIssuer] = await db
    .insert(institutions)
    .values({
      userId: employer.id,
      ndiId: employer.ndiId,
      name: employer.name,
      status: "approved",
    })
    .onConflictDoUpdate({
      target: institutions.ndiId,
      set: {
        userId: employer.id,
        name: employer.name,
        status: "approved",
        updatedAt: new Date(),
      },
    })
    .returning();

  await db
    .insert(institutions)
    .values({
      userId: null,
      ndiId: "NDI-INST-PENDING-001",
      name: "Bhutan Digital Academy",
      status: "pending",
    })
    .onConflictDoUpdate({
      target: institutions.ndiId,
      set: {
        name: "Bhutan Digital Academy",
        status: "pending",
        updatedAt: new Date(),
      },
    });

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
        "Dorji Sonam is a Computer Science graduate skilled in TypeScript, React, Next.js, Express.js, PostgreSQL, Docker, Git, and Data Analysis.",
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

  const frontendJob = await seedJobs(employer.id);
  await seedCredentialRecords(candidate, institution, employmentIssuer, institutionUser.id);
  await seedConsentRequest(candidate.id, employer.id, frontendJob?.id ?? null);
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
      minGpa: "60.00",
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
      minGpa: "55.00",
    });
  }

  const [frontendJob] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.title, "Frontend Developer"), eq(jobs.employerId, employerId)))
    .limit(1);

  await db
    .update(jobs)
    .set({
      minGpa: "60.00",
      updatedAt: new Date(),
    })
    .where(and(eq(jobs.title, "Frontend Developer"), eq(jobs.employerId, employerId)));

  await db
    .update(jobs)
    .set({
      minGpa: "55.00",
      updatedAt: new Date(),
    })
    .where(and(eq(jobs.title, "Data Analyst Intern"), eq(jobs.employerId, employerId)));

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
        .where(eq(users.ndiId, "1234"))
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

  return frontendJob ?? null;
}

async function seedCredentialRecords(
  candidate: typeof users.$inferSelect,
  institution: typeof institutions.$inferSelect,
  employmentIssuer: typeof institutions.$inferSelect,
  issuedById: string,
) {
  await upsertCredentialRecord({
    candidate,
    institution,
    issuedById,
    title: "Academic Certificate",
    credentialType: "Academic Certificate",
    courseName: "Computer Science",
    description: `Academic Certificate schema with mandatory fields: ${academicCertificateAttributes.join(", ")}.`,
    grade: "A",
    gpa: "72.00",
    issuedAt: new Date("2026-05-15T00:00:00.000Z"),
    legacyTitles: ["Bachelor of Computer Science"],
  });

  await upsertCredentialRecord({
    candidate,
    institution: employmentIssuer,
    issuedById: null,
    title: "Employment Record",
    credentialType: "Employment Record",
    courseName: "Frontend Developer",
    description: `Employment Record schema with mandatory fields: ${employmentRecordAttributes.join(", ")}.`,
    grade: "P2",
    gpa: "90.00",
    issuedAt: new Date("2026-05-16T00:00:00.000Z"),
  });
}

async function upsertCredentialRecord({
  candidate,
  institution,
  issuedById,
  title,
  credentialType,
  courseName,
  description,
  grade,
  gpa,
  issuedAt,
  legacyTitles = [],
}: {
  candidate: typeof users.$inferSelect;
  institution: typeof institutions.$inferSelect;
  issuedById: string | null;
  title: string;
  credentialType: string;
  courseName: string;
  description: string;
  grade: string;
  gpa: string;
  issuedAt: Date;
  legacyTitles?: string[];
}) {
  const searchableTitles = [title, ...legacyTitles];
  let existingCredential: typeof credentials.$inferSelect | undefined;

  for (const searchableTitle of searchableTitles) {
    const [row] = await db
      .select()
      .from(credentials)
      .where(
        and(
          eq(credentials.candidateId, candidate.id),
          eq(credentials.title, searchableTitle),
        ),
      )
      .limit(1);

    if (row) {
      existingCredential = row;
      break;
    }
  }

  const credentialId = existingCredential?.id ?? randomUUID();
  const createdAt = existingCredential?.createdAt ?? new Date();
  const updatedAt = new Date();
  const verificationUrl =
    existingCredential?.verificationUrl ?? buildVerificationUrl(credentialId);
  const hashInput = buildCredentialHashInput({
    credentialId,
    candidateId: candidate.id,
    candidateNdiId: candidate.ndiId,
    institutionId: institution.id,
    title,
    credentialType,
    issuedAt: issuedAt.toISOString(),
    createdAt: createdAt.toISOString(),
    salt: createSalt(),
  });
  const hash = hashCredentialInput(hashInput);
  const qrUrl = await QRCode.toDataURL(
    verificationUrl,
    verificationQrCodeOptions,
  );

  if (existingCredential) {
    await db
      .update(credentials)
      .set({
        institutionId: institution.id,
        issuedById,
        title,
        credentialType,
        courseName,
        description,
        grade,
        gpa,
        status: "active",
        hash,
        hashInput: { ...hashInput },
        qrUrl,
        verificationUrl,
        issuedAt,
        revokedAt: null,
        revokedReason: null,
        updatedAt,
      })
      .where(eq(credentials.id, existingCredential.id));
    return;
  }

  await db.insert(credentials).values({
    id: credentialId,
    candidateId: candidate.id,
    institutionId: institution.id,
    issuedById,
    title,
    credentialType,
    courseName,
    description,
    grade,
    gpa,
    status: "active",
    hash,
    hashInput: { ...hashInput },
    qrUrl,
    verificationUrl,
    issuedAt,
    createdAt,
    updatedAt,
  });
}

async function seedConsentRequest(
  candidateId: string,
  employerId: string,
  jobId: string | null,
) {
  if (!jobId) {
    return;
  }

  const [existingRequest] = await db
    .select()
    .from(consentRequests)
    .where(
      and(
        eq(consentRequests.candidateId, candidateId),
        eq(consentRequests.employerId, employerId),
        eq(consentRequests.jobId, jobId),
        eq(consentRequests.requestType, "profile_access"),
      ),
    )
    .limit(1);

  if (existingRequest) {
    return;
  }

  await db.insert(consentRequests).values({
    candidateId,
    employerId,
    jobId,
    requestType: "profile_access",
    message:
      "Bhutan Tech Solutions requests access to your profile, resume summary, and verified credential portfolio for the Frontend Developer role.",
    status: "pending",
    requestedAt: new Date("2026-05-16T03:00:00.000Z"),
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
