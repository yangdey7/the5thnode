import { apiRequest } from "@/services/api-client";
import type { NdiLoginSession, Role } from "@/types";

export function createNdiLoginSession(role: Role) {
  return apiRequest<NdiLoginSession>("/auth/ndi/sessions", {
    method: "POST",
    body: { role }
  });
}

export function getNdiLoginSession(sessionId: string) {
  return apiRequest<NdiLoginSession>(`/auth/ndi/sessions/${sessionId}`);
}
