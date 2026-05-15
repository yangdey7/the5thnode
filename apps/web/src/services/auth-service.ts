import { demoUsers } from "@/constants/roles";
import { apiRequest } from "@/services/api-client";
import type { AuthResponse, NdiLoginSession, Role } from "@/types";

export function loginWithMockNdi(role: Role) {
  const demoUser = demoUsers[role];

  return apiRequest<AuthResponse>("/auth/mock-login", {
    method: "POST",
    body: {
      ndiId: demoUser.ndiId,
      name: demoUser.name,
      role,
      email: demoUser.email,
      phone: demoUser.phone ?? null
    }
  });
}

export function createNdiLoginSession(role: Role) {
  return apiRequest<NdiLoginSession>("/auth/ndi/sessions", {
    method: "POST",
    body: { role }
  });
}

export function verifyNdiLoginSession(sessionId: string) {
  return apiRequest<AuthResponse>(`/auth/ndi/sessions/${sessionId}/verify`, {
    method: "POST"
  });
}

export function getNdiLoginSession(sessionId: string) {
  return apiRequest<NdiLoginSession>(`/auth/ndi/sessions/${sessionId}`);
}
