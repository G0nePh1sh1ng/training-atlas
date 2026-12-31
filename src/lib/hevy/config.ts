import "server-only";

// Published at https://developers.hevy.com/authentication (read 2026-12-29).
const DEFAULT_AUTHORIZATION_URL = "https://hevy.com/oauth/authorize";
const DEFAULT_TOKEN_URL = "https://hevy.com/api/token";
const DEFAULT_API_BASE_URL = "https://api.hevyapp.com";

const REQUIRED = [
  "APP_URL",
  "HEVY_CLIENT_ID",
  "HEVY_CLIENT_SECRET",
  "SESSION_ENCRYPTION_KEY",
] as const;

export interface HevyOAuthConfiguration {
  appUrl: URL;
  clientId: string;
  clientSecret: string;
  authorizationUrl: URL;
  tokenUrl: URL;
}

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE?.toLowerCase() !== "false";
}

export function getHevyApiBaseUrl(): URL {
  return serviceUrl("HEVY_API_BASE_URL", DEFAULT_API_BASE_URL);
}

/** Names of settings that are missing or unusable. Never includes their values. */
export function getMissingOAuthConfiguration(): string[] {
  const missing: string[] = REQUIRED.filter((name) => !process.env[name]?.trim());
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && !isOrigin(appUrl)) {
    missing.push("APP_URL (must be an HTTPS origin without a path)");
  }
  const key = process.env.SESSION_ENCRYPTION_KEY?.trim();
  if (key && Buffer.from(key, "base64").byteLength !== 32) {
    missing.push("SESSION_ENCRYPTION_KEY (must be base64 for 32 bytes)");
  }
  return missing;
}

export function getOAuthConfiguration(): HevyOAuthConfiguration {
  const missing = getMissingOAuthConfiguration();
  if (missing.length > 0) {
    throw new Error(`OAuth configuration is incomplete: ${missing.join(", ")}.`);
  }
  return {
    appUrl: new URL(process.env.APP_URL!.trim()),
    clientId: process.env.HEVY_CLIENT_ID!.trim(),
    clientSecret: process.env.HEVY_CLIENT_SECRET!.trim(),
    authorizationUrl: serviceUrl("HEVY_AUTHORIZATION_URL", DEFAULT_AUTHORIZATION_URL),
    tokenUrl: serviceUrl("HEVY_TOKEN_URL", DEFAULT_TOKEN_URL),
  };
}

export function getOAuthCallbackUrl(configuration: HevyOAuthConfiguration): URL {
  return new URL("/api/hevy/callback", configuration.appUrl);
}

/** Hevy's own address unless overridden, which local tests do with a stand-in server. */
function serviceUrl(name: string, fallback: string): URL {
  const url = new URL(process.env[name]?.trim() || fallback);
  if (!isSecure(url) || url.username || url.password || url.search || url.hash) {
    throw new Error(`${name} must be a plain HTTPS URL.`);
  }
  return url;
}

function isOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return isSecure(url) && url.pathname === "/" && !url.search && !url.hash;
  } catch {
    return false;
  }
}

function isSecure(url: URL): boolean {
  return (
    url.protocol === "https:" ||
    // Plain HTTP is only ever fine on the developer's own machine.
    (url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1"))
  );
}
