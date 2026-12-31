import "server-only";
import { randomUUID } from "node:crypto";
import { getOAuthCallbackUrl, getOAuthConfiguration } from "./config";

export interface OAuthTokens {
  accessToken: string;
  /** Works once: each refresh returns the next one. */
  refreshToken?: string;
  expiresAt?: number;
}

/** Hevy refused the sign-in itself, so only connecting again helps. */
export class SignInEndedError extends Error {
  constructor() {
    super("Hevy no longer accepts this sign-in.");
    this.name = "SignInEndedError";
  }
}

const REFRESH_MEMORY_MS = 60_000;
const refreshes = new Map<string, Promise<OAuthTokens>>();

export function createOAuthState(): string {
  return randomUUID();
}

/** Scopes are chosen in the Hevy portal, so the URL does not carry them. */
export function getAuthorizationUrl(state: string): URL {
  const configuration = getOAuthConfiguration();
  const url = new URL(configuration.authorizationUrl);
  url.searchParams.set("client_id", configuration.clientId);
  url.searchParams.set("redirect_uri", getOAuthCallbackUrl(configuration).toString());
  url.searchParams.set("state", state);
  return url;
}

export function exchangeAuthorizationCode(code: string): Promise<OAuthTokens> {
  return requestTokens({ grant_type: "authorization_code", code });
}

/**
 * Hevy accepts each refresh token once, so parallel requests that still hold the
 * old cookie share one refresh. The answer is remembered for a minute.
 */
export function refreshTokens(refreshToken: string): Promise<OAuthTokens> {
  const known = refreshes.get(refreshToken);
  if (known) {
    return known;
  }
  const refresh = requestTokens({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  refreshes.set(refreshToken, refresh);
  // A failed attempt may have been the network, so the next request can try again.
  refresh.catch(() => refreshes.delete(refreshToken));
  setTimeout(() => refreshes.delete(refreshToken), REFRESH_MEMORY_MS).unref?.();
  return refresh;
}

async function requestTokens(grant: Record<string, string>): Promise<OAuthTokens> {
  const configuration = getOAuthConfiguration();
  const response = await fetch(configuration.tokenUrl, {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams({
      ...grant,
      client_id: configuration.clientId,
      client_secret: configuration.clientSecret,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 400 || response.status === 401) {
    const body = (await response.json().catch(() => null)) as {
      error?: unknown;
    } | null;
    // Our own wrong settings must not look like the athlete leaving.
    if (grant.grant_type === "refresh_token" && body?.error !== "invalid_client") {
      throw new SignInEndedError();
    }
  }
  if (!response.ok) {
    throw new Error(`Hevy token request failed with HTTP ${response.status}.`);
  }

  const value = (await response.json()) as Record<string, unknown> | null;
  if (
    typeof value?.access_token !== "string" ||
    value.access_token.length === 0 ||
    String(value.token_type).toLowerCase() !== "bearer"
  ) {
    throw new Error("Hevy token response is missing a bearer access token.");
  }
  return {
    accessToken: value.access_token,
    ...(typeof value.refresh_token === "string" && value.refresh_token
      ? { refreshToken: value.refresh_token }
      : {}),
    ...(typeof value.expires_in === "number" && value.expires_in > 0
      ? { expiresAt: Date.now() + value.expires_in * 1000 }
      : {}),
  };
}
