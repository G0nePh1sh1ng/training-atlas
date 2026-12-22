import "server-only";
import { NextResponse } from "next/server";
import { HevyApiError } from "./api-client";
import { getHevySession } from "./session";

const PRIVATE = { "Cache-Control": "private, no-store" };

/** Runs a read with the caller's session. Tokens never leave the server. */
export async function withHevySession<T>(
  read: (accessToken: string) => Promise<T>,
): Promise<NextResponse> {
  let accessToken: string;
  try {
    const session = await getHevySession();
    if (!session) {
      return failure("Connect your Hevy account first.", 401);
    }
    accessToken = session.accessToken;
  } catch {
    return failure("Your Hevy session has expired. Connect again to continue.", 401);
  }

  try {
    return NextResponse.json(await read(accessToken), { headers: PRIVATE });
  } catch (error) {
    if (error instanceof HevyApiError) {
      if (error.status === 401 || error.status === 403) {
        return failure("Hevy no longer accepts this connection. Connect again.", 401);
      }
      if (error.status === 429) {
        return failure("Hevy is busy right now. Wait a minute, then try again.", 503);
      }
    }
    return failure("Hevy did not return your training history. Try again.", 502);
  }
}

export function readPageNumber(request: Request): number {
  const page = Number(new URL(request.url).searchParams.get("page") ?? "1");
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

function failure(error: string, status: number): NextResponse {
  return NextResponse.json({ error }, { status, headers: PRIVATE });
}
