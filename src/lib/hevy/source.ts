import "server-only";
import { connection } from "next/server";
import { parseSample, type Sample } from "@/lib/rewind/demo";
import { isDemoMode } from "./config";
import { getHevySession } from "./session";

export type HistorySource =
  | { kind: "demo"; sample: Sample; forced: boolean }
  | { kind: "live" }
  | { kind: "disconnected" }
  | { kind: "error"; message: string };

export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Decides where a page's training history comes from. `?demo=year|new|empty`
 * always shows a sample athlete, even on a connected deployment.
 */
export async function resolveHistorySource(
  searchParams: PageSearchParams,
): Promise<HistorySource> {
  await connection();
  const { demo } = await searchParams;
  const requested = Array.isArray(demo) ? demo[0] : demo;
  if (isDemoMode() || requested !== undefined) {
    return { kind: "demo", sample: parseSample(requested), forced: !isDemoMode() };
  }
  try {
    return (await getHevySession()) ? { kind: "live" } : { kind: "disconnected" };
  } catch (error) {
    return {
      kind: "error",
      message: error instanceof Error ? error.message : "The saved session is invalid.",
    };
  }
}
