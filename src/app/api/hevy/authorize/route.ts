import { NextResponse } from "next/server";
import { getMissingOAuthConfiguration, getOAuthConfiguration } from "@/lib/hevy/config";
import { createOAuthState, getAuthorizationUrl } from "@/lib/hevy/oauth";
import { saveOAuthState } from "@/lib/hevy/session";

export async function GET(request: Request) {
  if (getMissingOAuthConfiguration().length > 0) {
    return new Response(null, { status: 303, headers: { Location: "/connect" } });
  }
  // The state cookie only comes back on the origin that Hevy redirects to.
  const { appUrl } = getOAuthConfiguration();
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host !== appUrl.host) {
    return NextResponse.redirect(new URL("/api/hevy/authorize", appUrl));
  }

  const state = createOAuthState();
  await saveOAuthState(state);
  return NextResponse.redirect(getAuthorizationUrl(state));
}
