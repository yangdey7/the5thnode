import { API_BASE_URL, ApiRequestError } from "@/services/api-client";
import { useAuthStore } from "@/features/auth/store";
import type { ApiResponse } from "@/types";

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string | null;
};

function getAuthToken(explicitToken?: string | null) {
  return explicitToken ?? useAuthStore.getState().token;
}

function readResponseError(payload: unknown, status: number) {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error?: unknown }).error;

    if (error && typeof error === "object") {
      return {
        message:
          "message" in error
            ? String((error as { message?: unknown }).message)
            : `Request failed with status ${status}`,
        code:
          "code" in error
            ? String((error as { code?: unknown }).code)
            : undefined,
      };
    }
  }

  return {
    message:
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message?: unknown }).message)
        : `Request failed with status ${status}`,
    code:
      payload && typeof payload === "object" && "code" in payload
        ? String((payload as { code?: unknown }).code)
        : undefined,
  };
}

export async function api<T>(path: string, options: ApiOptions = {}) {
  const { body, headers, token, ...requestOptions } = options;
  const requestHeaders = new Headers(headers);
  const authToken = getAuthToken(token);

  if (authToken) {
    requestHeaders.set("Authorization", `Bearer ${authToken}`);
  }

  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...requestOptions,
    headers: requestHeaders,
    body:
      body === undefined || isFormData
        ? (body as BodyInit | undefined)
        : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const { message, code } = readResponseError(payload, response.status);
    throw new ApiRequestError(message, response.status, code);
  }

  if (payload && typeof payload === "object" && "data" in payload) {
    const wrapped = payload as ApiResponse<T>;

    if (wrapped.error) {
      throw new ApiRequestError(wrapped.error.message, response.status, wrapped.error.code);
    }

    return wrapped.data as T;
  }

  return payload as T;
}

