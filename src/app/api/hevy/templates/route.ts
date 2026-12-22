import { getExerciseTemplatesPage } from "@/lib/hevy/api-client";
import { readPageNumber, withHevySession } from "@/lib/hevy/proxy";

export async function GET(request: Request) {
  const page = readPageNumber(request);
  return withHevySession((accessToken) => getExerciseTemplatesPage(accessToken, page));
}
