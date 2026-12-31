import "server-only";
import type { ExerciseTemplateInfo } from "@/lib/atlas/normalize";
import { getHevyApiBaseUrl } from "./config";
import type { HevyWorkout } from "./types";

const MAX_RETRIES = 2;

export class HevyApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "HevyApiError";
  }
}

export interface Page<T> {
  pageCount: number;
  items: T[];
}

/** Notes, photos and descriptions are dropped here, so they never reach the browser. */
export async function getWorkoutsPage(
  accessToken: string,
  page: number,
): Promise<Page<HevyWorkout>> {
  return getPage(accessToken, "workouts", page, 10, (value) => {
    if (
      typeof value.id !== "string" ||
      typeof value.title !== "string" ||
      typeof value.start_time !== "string"
    ) {
      throw new Error("Hevy returned an invalid workout.");
    }
    return {
      id: value.id,
      title: value.title,
      start_time: value.start_time,
      exercises: ((value.exercises ?? []) as NonNullable<HevyWorkout["exercises"]>).map(
        (exercise) => ({
          title: exercise.title,
          exercise_template_id: exercise.exercise_template_id,
          sets: (exercise.sets ?? []).map(({ type, weight_kg, reps }) => ({
            type,
            weight_kg,
            reps,
          })),
        }),
      ),
    };
  });
}

export async function getExerciseTemplatesPage(
  accessToken: string,
  page: number,
): Promise<Page<ExerciseTemplateInfo>> {
  return getPage(accessToken, "exercise_templates", page, 100, (value) => ({
    id: String(value.id),
    type: String(value.type ?? ""),
    primary: String(value.primary_muscle_group ?? ""),
    secondary: Array.isArray(value.secondary_muscle_groups)
      ? value.secondary_muscle_groups.map(String)
      : [],
  }));
}

export async function getWeightUnit(accessToken: string): Promise<"kg" | "lb"> {
  const value = (await requestJson(apiUrl("v1/user/info"), accessToken)) as {
    data?: { weight_unit?: unknown };
    weight_unit?: unknown;
  } | null;
  // The published schema and its response wrapper disagree, so both are read.
  return (value?.data?.weight_unit ?? value?.weight_unit) === "lbs" ? "lb" : "kg";
}

async function getPage<T>(
  accessToken: string,
  resource: "workouts" | "exercise_templates",
  page: number,
  pageSize: number,
  parse: (value: Record<string, unknown>) => T,
): Promise<Page<T>> {
  const url = apiUrl(`v1/${resource}`);
  url.searchParams.set("page", String(page));
  url.searchParams.set("pageSize", String(pageSize));
  let value: Record<string, unknown> | null;
  try {
    value = (await requestJson(url, accessToken)) as Record<string, unknown> | null;
  } catch (error) {
    // An account with nothing logged has no first page.
    if (page === 1 && error instanceof HevyApiError && error.status === 404) {
      return { pageCount: 0, items: [] };
    }
    throw error;
  }
  const items = value?.[resource];
  if (!Array.isArray(items) || !Number.isInteger(value?.page_count)) {
    throw new Error(`Hevy returned an invalid ${resource} page.`);
  }
  return {
    pageCount: value!.page_count as number,
    items: items.map((item) => parse(item as Record<string, unknown>)),
  };
}

function apiUrl(path: string): URL {
  const base = getHevyApiBaseUrl();
  return new URL(path, base.href.endsWith("/") ? base : `${base.href}/`);
}

async function requestJson(url: URL, accessToken: string): Promise<unknown> {
  for (let attempt = 0; ; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      // A dropped connection or a timeout. Only reads come through here, so one more
      // try is safe.
      if (attempt >= 1) {
        throw error;
      }
      continue;
    }
    if (response.ok) {
      return response.json();
    }
    // A 429 lasts until a five-minute window ends, so retrying it only adds load.
    if (response.status < 500 || attempt >= MAX_RETRIES) {
      throw new HevyApiError(
        `Hevy API request failed with HTTP ${response.status}.`,
        response.status,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
  }
}
