import { clearHevySession } from "@/lib/hevy/session";

export async function POST() {
  await clearHevySession();
  return new Response(null, { status: 303, headers: { Location: "/connect?done=1" } });
}
