import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { refreshTokens, SignInEndedError, type OAuthTokens } from "./oauth";

const SESSION_COOKIE_NAME = "hevy_session";
const OAUTH_STATE_COOKIE_NAME = "hevy_oauth_state";
const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const REFRESH_AHEAD_MS = 2 * 60_000;

export type HevySession = OAuthTokens;

/** The cookie was not written by this app with its current key. */
export class BrokenSessionError extends Error {
  constructor() {
    super("The saved Hevy session cannot be read.");
    this.name = "BrokenSessionError";
  }
}

/** True when a saved session exists and can still be used or refreshed. */
export async function hasHevySession(): Promise<boolean> {
  const session = await readSession();
  return (
    session !== null && (session.refreshToken !== undefined || !isExpiring(session))
  );
}

/**
 * An access token that works now. Refreshing rewrites the cookie, so this may
 * only run in a route handler.
 */
export async function getAccessToken(): Promise<string | null> {
  const session = await readSession();
  if (!session) {
    return null;
  }
  if (!isExpiring(session)) {
    return session.accessToken;
  }
  if (!session.refreshToken) {
    throw new SignInEndedError();
  }
  const refreshed = await refreshTokens(session.refreshToken);
  await saveHevySession(refreshed);
  return refreshed.accessToken;
}

export async function saveHevySession(session: HevySession): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    SESSION_COOKIE_NAME,
    encryptSession(session),
    cookieOptions(SESSION_MAX_AGE_SECONDS),
  );
}

export async function saveOAuthState(state: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    OAUTH_STATE_COOKIE_NAME,
    state,
    cookieOptions(OAUTH_STATE_MAX_AGE_SECONDS),
  );
}

export async function consumeOAuthState(): Promise<string | undefined> {
  const cookieStore = await cookies();
  const state = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;
  cookieStore.delete(OAUTH_STATE_COOKIE_NAME);
  return state;
}

export async function clearHevySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(OAUTH_STATE_COOKIE_NAME);
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

function isExpiring(session: HevySession): boolean {
  return (
    session.expiresAt !== undefined &&
    session.expiresAt - REFRESH_AHEAD_MS <= Date.now()
  );
}

async function readSession(): Promise<HevySession | null> {
  const cookieStore = await cookies();
  const encrypted = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return encrypted ? decryptSession(encrypted) : null;
}

function encryptSession(session: HevySession): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const plaintext = Buffer.from(JSON.stringify(session), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString("base64url");
}

function decryptSession(value: string): HevySession {
  const key = getEncryptionKey();
  try {
    const encrypted = Buffer.from(value, "base64url");
    if (encrypted.byteLength < 29) {
      throw new Error("Invalid encrypted session.");
    }

    const iv = encrypted.subarray(0, 12);
    const tag = encrypted.subarray(12, 28);
    const ciphertext = encrypted.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    const parsed: unknown = JSON.parse(plaintext.toString("utf8"));
    if (!isHevySession(parsed)) {
      throw new Error("Invalid encrypted session.");
    }

    return parsed;
  } catch {
    throw new BrokenSessionError();
  }
}

function isHevySession(value: unknown): value is HevySession {
  if (
    typeof value !== "object" ||
    value === null ||
    typeof (value as Record<string, unknown>).accessToken !== "string"
  ) {
    return false;
  }

  const session = value as Record<string, unknown>;
  return (
    (session.expiresAt === undefined ||
      (typeof session.expiresAt === "number" && Number.isFinite(session.expiresAt))) &&
    (session.refreshToken === undefined || typeof session.refreshToken === "string")
  );
}

function getEncryptionKey(): Buffer {
  const encoded = process.env.SESSION_ENCRYPTION_KEY;
  if (!encoded) {
    throw new Error("SESSION_ENCRYPTION_KEY is required for OAuth sessions.");
  }
  const key = Buffer.from(encoded, "base64");
  if (key.byteLength !== 32) {
    throw new Error("SESSION_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  }
  return key;
}
