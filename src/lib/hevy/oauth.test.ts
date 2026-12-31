import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  exchangeAuthorizationCode,
  getAuthorizationUrl,
  refreshTokens,
  SignInEndedError,
} from "./oauth";

function tokens(patch: Record<string, unknown> = {}) {
  return Response.json({
    access_token: "access-token",
    token_type: "Bearer",
    expires_in: 3600,
    refresh_token: "refresh-2",
    ...patch,
  });
}

describe("Hevy sign-in", () => {
  beforeEach(() => {
    vi.stubEnv("APP_URL", "https://atlas.example");
    vi.stubEnv("HEVY_CLIENT_ID", "client-id");
    vi.stubEnv("HEVY_CLIENT_SECRET", "client-secret");
    vi.stubEnv("SESSION_ENCRYPTION_KEY", Buffer.alloc(32).toString("base64"));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends people to Hevy's published address", () => {
    const url = getAuthorizationUrl("state-value");
    expect(url.origin + url.pathname).toBe("https://hevy.com/oauth/authorize");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "client-id",
      redirect_uri: "https://atlas.example/api/hevy/callback",
      state: "state-value",
    });
  });

  it("exchanges a code from the server", async () => {
    const fetchMock = vi.fn().mockResolvedValue(tokens());
    vi.stubGlobal("fetch", fetchMock);
    const result = await exchangeAuthorizationCode("the-code");
    expect(result).toMatchObject({
      accessToken: "access-token",
      refreshToken: "refresh-2",
    });
    expect(result.expiresAt).toBeGreaterThan(Date.now());
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe("https://hevy.com/api/token");
    expect(Object.fromEntries(init.body as URLSearchParams)).toEqual({
      grant_type: "authorization_code",
      code: "the-code",
      client_id: "client-id",
      client_secret: "client-secret",
    });
  });

  it("tells a refused sign-in apart from Hevy being down or our own mistake", async () => {
    const refreshWith = (answer: () => Promise<Response>, token: string) => {
      vi.stubGlobal("fetch", vi.fn(answer));
      return refreshTokens(token).catch((error: unknown) => error);
    };
    const refused = await refreshWith(
      async () => Response.json({ error: "invalid_grant" }, { status: 400 }),
      "a",
    );
    expect(refused).toBeInstanceOf(SignInEndedError);
    const down = await refreshWith(
      async () => new Response(null, { status: 503 }),
      "b",
    );
    expect(down).not.toBeInstanceOf(SignInEndedError);
    const ours = await refreshWith(
      async () => Response.json({ error: "invalid_client" }, { status: 401 }),
      "c",
    );
    expect(ours).not.toBeInstanceOf(SignInEndedError);
  });

  it("spends a refresh token once, even when requests overlap", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => tokens());
    vi.stubGlobal("fetch", fetchMock);
    const [left, right] = await Promise.all([
      refreshTokens("refresh-1"),
      refreshTokens("refresh-1"),
    ]);
    expect(left).toEqual(right);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses a response without a bearer token", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(tokens({ token_type: "mac" })));
    await expect(exchangeAuthorizationCode("x")).rejects.toThrow("bearer");
  });

  it("names what is missing", () => {
    vi.stubEnv("HEVY_CLIENT_ID", "");
    expect(() => getAuthorizationUrl("state")).toThrow("HEVY_CLIENT_ID");
  });
});
