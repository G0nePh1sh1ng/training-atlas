import { getWorkoutEventsPage } from "@/lib/hevy/api-client";
import { readPageNumber, withHevySession } from "@/lib/hevy/proxy";
import type { WorkoutEvent } from "@/lib/hevy/types";

export async function GET(request: Request) {
  const page = readPageNumber(request);
  return withHevySession(async (accessToken) => {
    const result = await getWorkoutEventsPage(accessToken, { page });
    return {
      page: result.page,
      pageCount: result.page_count,
      events: result.events.map(minimize),
    };
  });
}

/** Notes, descriptions and media are never needed, so they never reach the browser. */
function minimize(event: WorkoutEvent): WorkoutEvent {
  if (event.type === "deleted") {
    return event;
  }
  const { id, title, start_time, end_time, updated_at, exercises } = event.workout;
  return {
    type: "updated",
    workout: {
      id,
      title,
      start_time,
      end_time,
      updated_at,
      exercises: (exercises ?? []).map((exercise) => ({
        title: exercise.title,
        exercise_template_id: exercise.exercise_template_id,
        sets: (exercise.sets ?? []).map((set) => ({
          type: set.type,
          weight_kg: set.weight_kg,
          reps: set.reps,
        })),
      })),
    },
  };
}
