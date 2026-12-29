import "server-only";
import { connection } from "next/server";
import { parseSample, type Sample } from "@/lib/atlas/demo";
import { isDemoMode } from "./config";
import { hasHevySession } from "./session";

export type HistorySource =
  | { kind: "sample"; sample: Sample; canConnect: boolean }
  | { kind: "live" }
  | { kind: "expired" };

export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Decides whose training the atlas shows. Without a connection it is a sample
 * athlete, and `?demo=full|new|empty` always asks for one.
 */
export async function resolveHistorySource(
  searchParams: PageSearchParams,
): Promise<HistorySource> {
  await connection();
  const { demo } = await searchParams;
  const requested = Array.isArray(demo) ? demo[0] : demo;
  const canConnect = !isDemoMode();
  if (canConnect && requested === undefined) {
    try {
      if (await hasHevySession()) {
        return { kind: "live" };
      }
    } catch {
      return { kind: "expired" };
    }
  }
  return { kind: "sample", sample: parseSample(requested), canConnect };
}
