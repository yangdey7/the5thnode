import "dotenv/config";
import { z } from "zod";

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
);

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string()
    .url()
    .default("postgres://drukcred:drukcred@localhost:5432/drukcred"),
  JWT_SECRET: z.string().min(12).default("local-demo-secret"),
  FRONTEND_PUBLIC_URL: z.string().url().default("http://localhost:3000"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  UPLOAD_DIR: z.string().default("uploads/resumes"),
  MAX_UPLOAD_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(5 * 1024 * 1024),
  NDI_AUTH_BASE_URL: z
    .string()
    .url()
    .default("https://staging.bhutanndi.com"),
  NDI_CLIENT_BASE_URL: z
    .string()
    .url()
    .default("https://demo-client.bhutanndi.com"),
  NDI_CLIENT_ID: optionalString,
  NDI_CLIENT_SECRET: optionalString,
  NDI_LOGIN_SCHEMA_ID: optionalString,
  NDI_LOGIN_SCHEMA_NAME: optionalString,
  NDI_LOGIN_SCHEMA_VERSION: optionalString,
  NDI_LOGIN_ISSUER_DID: optionalString,
  NDI_LOGIN_CRED_DEF_ID: optionalString,
  NDI_ACADEMIC_CERTIFICATE_SCHEMA_ID: z
    .string()
    .url()
    .default(
      "https://dev-schema.ngotag.com/schemas/ff021513-94b1-407d-a0ee-bb829531df42",
    ),
  NDI_NATS_URL: z
    .string()
    .url()
    .default("wss://natsdemoclient.bhutanndi.com"),
  NDI_NATS_NKEY: optionalString,
});

export const env = envSchema.parse(process.env);
