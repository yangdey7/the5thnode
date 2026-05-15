import { mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { env } from "../config/env";
import { ApiError } from "../middleware/error";

export async function ensureUploadDir() {
  const uploadRoot = path.resolve(env.UPLOAD_DIR);
  await mkdir(uploadRoot, { recursive: true });
  return uploadRoot;
}

export async function buildSafeResumePath(originalName: string) {
  const uploadRoot = await ensureUploadDir();
  const extension = path.extname(originalName).toLowerCase() || ".pdf";
  const safeName = `${randomUUID()}${extension}`;
  const targetPath = path.resolve(uploadRoot, safeName);

  if (!targetPath.startsWith(uploadRoot)) {
    throw new ApiError(400, "Unsafe upload path", "unsafe_upload_path");
  }

  return targetPath;
}
