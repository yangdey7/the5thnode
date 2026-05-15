import { Router } from "express";
import { z } from "zod";

import { asyncHandler } from "../../middleware/error";
import {
  verifyCredentialByHash,
  verifyCredentialById,
} from "../../services/verification.service";

export const verificationRouter = Router();

const hashVerificationSchema = z.object({
  hash: z.string().min(16),
});

verificationRouter.get(
  "/:credentialId",
  asyncHandler(async (req, res) => {
    const result = await verifyCredentialById(req.params.credentialId, req);
    res.json(result);
  }),
);

verificationRouter.post(
  "/hash",
  asyncHandler(async (req, res) => {
    const body = hashVerificationSchema.parse(req.body);
    const result = await verifyCredentialByHash(body.hash, req);
    res.json(result);
  }),
);
