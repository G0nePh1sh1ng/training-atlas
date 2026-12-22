import { getWeightUnit } from "@/lib/hevy/api-client";
import { withHevySession } from "@/lib/hevy/proxy";

export async function GET() {
  return withHevySession(async (accessToken) => ({
    unit: await getWeightUnit(accessToken),
  }));
}
