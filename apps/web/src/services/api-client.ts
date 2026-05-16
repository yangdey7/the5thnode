const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

export const API_BASE_URL = configuredApiBaseUrl
  ? configuredApiBaseUrl.replace(/\/$/, "")
  : "http://localhost:4000/api";

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string | null;
};

export class ApiRequestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

function readErrorPayload(payload: unknown, status: number) {
  if (!payload || typeof payload !== "object") {
    return {
      message: `Request failed with status ${status}`,
      code: undefined
    };
  }

  if ("error" in payload) {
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
            : undefined
      };
    }
  }

  return {
    message: "message" in payload ? String((payload as { message?: unknown }).message) : `Request failed with status ${status}`,
    code: "code" in payload ? String((payload as { code?: unknown }).code) : undefined
  };
}

export async function apiRequest<TResponse>(path: string, options: ApiRequestOptions = {}) {
  const { body, headers, token, ...requestOptions } = options;
  const requestHeaders = new Headers(headers);

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...requestOptions,
    headers: requestHeaders,
    body: body === undefined || isFormData ? (body as BodyInit | undefined) : JSON.stringify(body)
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const { message, code } = readErrorPayload(payload, response.status);

    throw new ApiRequestError(message, response.status, code);
  }

  return payload as TResponse;
}

export function getErrorMessage(error: unknown) {
  if (error instanceof ApiRequestError) {
    if (
      error.code === "ndi_config_incomplete" ||
      error.code === "ndi_issuer_config_incomplete"
    ) {
      return "Bhutan NDI services are not available right now. Please contact the system administrator.";
    }

    if (error.status === 404 && error.code?.endsWith("user_not_found")) {
      return "No NDI profile is configured for the selected role.";
    }

    return error.message;
  }

  if (error instanceof TypeError) {
    return "Unable to reach the DrukCred API. Start the backend on port 4000 and try again.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}
