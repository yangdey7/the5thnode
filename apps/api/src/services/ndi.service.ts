import { env } from "../config/env";
import {
  connect,
  nkeyAuthenticator,
  type NatsConnection,
} from "nats.ws";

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

type NdiIssueCredentialResponse = {
  statusCode: number;
  message: string;
  data: {
    credInviteURL: string;
    deepLinkURL?: string;
    issueCredThreadId: string;
    relationshipDid?: string;
    revocationId?: string;
  };
};

type NdiProofHandler = (payload: unknown) => unknown | Promise<unknown>;
type NdiProofRestriction = {
  schema_id?: string;
  schema_name?: string;
  schema_version?: string;
  issuer_did?: string;
  cred_def_id?: string;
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
let natsConnectionPromise: Promise<NatsConnection> | null = null;
let natsSubscriptionStarted = false;

const proofThreadHandlers = new Map<string, NdiProofHandler>();

export type NdiAcademicCertificateCredentialData = {
  "Issuer Name": string;
  "Student ID": number;
  "Student Name": string;
  "Title of Award": string;
  "College Name": string;
};

export function isNdiVerifierConfigured() {
  return Boolean(
    env.NDI_CLIENT_ID &&
      env.NDI_CLIENT_SECRET &&
      (env.NDI_LOGIN_SCHEMA_ID ||
        env.NDI_LOGIN_SCHEMA_NAME ||
        env.NDI_LOGIN_CRED_DEF_ID),
  );
}

export function isNdiNatsConfigured() {
  return Boolean(
    isNdiVerifierConfigured() &&
      env.NDI_NATS_URL &&
      env.NDI_NATS_NKEY,
  );
}

export function isNdiIssuerConfigured() {
  return Boolean(
    isNdiVerifierConfigured() &&
      env.NDI_ACADEMIC_CERTIFICATE_SCHEMA_ID &&
      env.NDI_NATS_URL &&
      env.NDI_NATS_NKEY,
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

function getNdiLoginRestrictions() {
  const restriction: NdiProofRestriction = {};

  if (env.NDI_LOGIN_CRED_DEF_ID) {
    restriction.cred_def_id = env.NDI_LOGIN_CRED_DEF_ID;
  } else if (env.NDI_LOGIN_SCHEMA_NAME) {
    restriction.schema_name = env.NDI_LOGIN_SCHEMA_NAME;
  } else if (env.NDI_LOGIN_SCHEMA_ID) {
    restriction.schema_id = env.NDI_LOGIN_SCHEMA_ID;
  }

  if (env.NDI_LOGIN_ISSUER_DID) {
    restriction.issuer_did = env.NDI_LOGIN_ISSUER_DID;
  }

  return [restriction];
}

export async function createNdiLoginProofRequest() {
  if (!isNdiVerifierConfigured()) {
    throw new Error(
      "NDI_CLIENT_ID, NDI_CLIENT_SECRET, and a login credential restriction are required",
    );
  }

  const restrictions = getNdiLoginRestrictions();

  const response = await ndiRequest<NdiProofRequestResponse>("/verifier/v1/proof-request", {
    method: "POST",
    body: JSON.stringify({
      proofName: "Sign in with NDI",
      proofAttributes: ["Full Name", "ID Number"].map((name) => ({
        name,
        restrictions,
      })),
      purpose: "login",
      authenticationLevel: "Standard",
      isShortenUrl: true,
    }),
  });

  return response.data;
}

export async function createNdiHolderDiscoveryProofRequest() {
  if (!isNdiVerifierConfigured()) {
    throw new Error(
      "NDI_CLIENT_ID, NDI_CLIENT_SECRET, and a login credential restriction are required",
    );
  }

  const restrictions = getNdiLoginRestrictions();

  const response = await ndiRequest<NdiProofRequestResponse>("/verifier/v1/proof-request", {
    method: "POST",
    body: JSON.stringify({
      proofName: "Confirm identity to receive Academic Certificate",
      proofAttributes: [
        {
          name: "Full Name",
          restrictions,
        },
      ],
      purpose: "ekyc",
      authenticationLevel: "Standard",
      isShortenUrl: true,
    }),
  });

  return response.data;
}

export async function createNdiAcademicCertificateOffer(input: {
  holderDID: string;
  credentialData: NdiAcademicCertificateCredentialData;
}) {
  const response = await ndiRequest<NdiIssueCredentialResponse>(
    "/issuer/v1/issue-credential",
    {
      method: "POST",
      body: JSON.stringify({
        credentialData: input.credentialData,
        schemaId: env.NDI_ACADEMIC_CERTIFICATE_SCHEMA_ID,
        holderDID: input.holderDID,
      }),
    },
  );

  return response.data;
}

function getNdiMessageThreadId(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const envelope = payload as {
    pattern?: unknown;
    data?: { thid?: unknown };
  };

  if (typeof envelope.pattern === "string") {
    return envelope.pattern;
  }

  return typeof envelope.data?.thid === "string" ? envelope.data.thid : null;
}

function startNdiNatsSubscription(connection: NatsConnection) {
  if (natsSubscriptionStarted) {
    return;
  }

  natsSubscriptionStarted = true;
  // NDI publishes the same result on multiple subjects; the payload pattern/thid is the stable router key.
  const subscription = connection.subscribe(">");

  void (async () => {
    for await (const message of subscription) {
      let payload: unknown;

      try {
        payload = JSON.parse(message.string());
      } catch (error) {
        console.error("Unable to parse Bhutan NDI NATS message", error);
        continue;
      }

      const threadId = getNdiMessageThreadId(payload);

      if (!threadId) {
        continue;
      }

      const handler = proofThreadHandlers.get(threadId);

      if (!handler) {
        continue;
      }

      try {
        await handler(payload);
      } catch (error) {
        console.error("Unable to handle Bhutan NDI proof result", error);
      }
    }
  })().catch((error) => {
    console.error("Bhutan NDI NATS subscription stopped", error);
    natsSubscriptionStarted = false;
  });
}

async function getNdiNatsConnection() {
  if (!env.NDI_NATS_NKEY) {
    throw new Error("NDI_NATS_NKEY is required for Bhutan NDI NATS delivery");
  }

  if (!natsConnectionPromise) {
    natsConnectionPromise = connect({
      servers: [env.NDI_NATS_URL],
      authenticator: nkeyAuthenticator(new TextEncoder().encode(env.NDI_NATS_NKEY)),
    })
      .then((connection) => {
        void connection.closed().then((error) => {
          if (error) {
            console.error("Bhutan NDI NATS connection closed", error);
          }

          natsConnectionPromise = null;
          natsSubscriptionStarted = false;
        });

        return connection;
      })
      .catch((error) => {
        natsConnectionPromise = null;
        natsSubscriptionStarted = false;
        throw error;
      });
  }

  const connection = await natsConnectionPromise;
  startNdiNatsSubscription(connection);

  return connection;
}

export async function watchNdiProofThread(
  threadId: string,
  handler: NdiProofHandler,
) {
  if (!isNdiNatsConfigured()) {
    return false;
  }

  proofThreadHandlers.set(threadId, handler);

  try {
    await getNdiNatsConnection();
  } catch (error) {
    proofThreadHandlers.delete(threadId);
    throw error;
  }

  return true;
}

export function unwatchNdiProofThread(threadId: string) {
  proofThreadHandlers.delete(threadId);
}
