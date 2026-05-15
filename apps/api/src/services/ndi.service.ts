import { env } from "../config/env";

type NdiTokenResponse = {
  access_token: string;
  expires_in: number;
  token_type: string;
};

type NdiProofRequestResponse = {
  statusCode: number;
  message: string;
  data: {
    proofRequestThreadId: string;
    deepLinkURL?: string;
    proofRequestURL: string;
  };
};

class NdiApiError extends Error {
  status: number;
  body: string;

  constructor(status: number, body: string) {
    super(`NDI API request failed: ${status} ${body}`);
    this.name = "NdiApiError";
    this.status = status;
    this.body = body;
  }
}

let token: string | null = null;
let tokenExpiresAt = 0;
let registeredWebhookUrl: string | null = null;

export function isNdiVerifierConfigured() {
  return Boolean(env.NDI_CLIENT_ID && env.NDI_CLIENT_SECRET && env.NDI_LOGIN_SCHEMA_NAME);
}

export function isNdiWebhookConfigured() {
  return Boolean(
    isNdiVerifierConfigured() &&
      env.NDI_WEBHOOK_PUBLIC_URL &&
      env.NDI_WEBHOOK_CLIENT_SECRET,
  );
}

async function fetchNdiToken() {
  if (!env.NDI_CLIENT_ID || !env.NDI_CLIENT_SECRET) {
    throw new Error("NDI_CLIENT_ID and NDI_CLIENT_SECRET are required");
  }

  const body = new URLSearchParams({
    client_id: env.NDI_CLIENT_ID,
    client_secret: env.NDI_CLIENT_SECRET,
    grant_type: "client_credentials",
  });

  const response = await fetch(`${env.NDI_AUTH_BASE_URL}/authentication/v1/authenticate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const text = await response.text();

  if (!response.ok) {
    throw new NdiApiError(response.status, text);
  }

  const payload = JSON.parse(text) as NdiTokenResponse;
  token = payload.access_token;
  tokenExpiresAt = Date.now() + (payload.expires_in - 300) * 1000;

  return token;
}

async function getNdiToken() {
  if (!token || Date.now() >= tokenExpiresAt) {
    return fetchNdiToken();
  }

  return token;
}

async function ndiRequest<TResponse>(path: string, init: RequestInit) {
  const accessToken = await getNdiToken();
  const headers = new Headers(init.headers);

  headers.set("Authorization", `Bearer ${accessToken}`);
  headers.set("Content-Type", "application/json");

  const response = await fetch(`${env.NDI_CLIENT_BASE_URL}${path}`, {
    ...init,
    headers,
  });
  const text = await response.text();

  if (!response.ok) {
    throw new NdiApiError(response.status, text);
  }

  return JSON.parse(text) as TResponse;
}

export async function createNdiLoginProofRequest() {
  if (!env.NDI_LOGIN_SCHEMA_NAME) {
    throw new Error("NDI_LOGIN_SCHEMA_NAME is required");
  }

  const response = await ndiRequest<NdiProofRequestResponse>("/verifier/v1/proof-request", {
    method: "POST",
    body: JSON.stringify({
      proofName: "Sign in with NDI",
      proofAttributes: ["Full Name", "ID Number"].map((name) => ({
        name,
        restrictions: [
          {
            schema_name: env.NDI_LOGIN_SCHEMA_NAME,
          },
        ],
      })),
      purpose: "login",
      authenticationLevel: "Standard",
      isShortenUrl: true,
    }),
  });

  return response.data;
}

export async function subscribeNdiWebhook(threadId: string) {
  if (!isNdiWebhookConfigured()) {
    return false;
  }

  const publicUrl = env.NDI_WEBHOOK_PUBLIC_URL?.replace(/\/$/, "");

  if (!publicUrl || !env.NDI_WEBHOOK_CLIENT_SECRET) {
    return false;
  }

  if (registeredWebhookUrl !== publicUrl) {
    try {
      await ndiRequest("/webhook/v1/register", {
        method: "POST",
        body: JSON.stringify({
          webhookId: env.NDI_WEBHOOK_ID,
          webhookURL: `${publicUrl}/api/auth/ndi/webhook`,
          authentication: {
            type: "OAuth2",
            version: "v1",
            data: {
              url: `${publicUrl}/api/auth/ndi/webhook/oauth/token`,
              grant_type: "client_credentials",
              client_id: env.NDI_WEBHOOK_CLIENT_ID,
              client_secret: env.NDI_WEBHOOK_CLIENT_SECRET,
            },
          },
        }),
      });
    } catch (error) {
      if (!(error instanceof NdiApiError) || !/already|exist|duplicate/i.test(error.body)) {
        throw error;
      }
    }

    registeredWebhookUrl = publicUrl;
  }

  await ndiRequest("/webhook/v1/subscribe", {
    method: "POST",
    body: JSON.stringify({
      webhookId: env.NDI_WEBHOOK_ID,
      threadId,
    }),
  });

  return true;
}
