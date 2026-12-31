"use client";

import { useSyncExternalStore } from "react";
import type { HevyWorkout } from "@/lib/hevy/types";
import type { Unit } from "@/lib/atlas/format";
import { normalizeWorkouts, type ExerciseTemplateInfo } from "@/lib/atlas/normalize";
import type { TrainingWorkout } from "@/lib/atlas/types";

export type LiveHistory =
  | { status: "loading"; page: number; pageCount: number | null }
  | { status: "ready"; workouts: TrainingWorkout[] }
  | { status: "error"; message: string; reconnect: boolean };

interface State {
  unit: Unit;
  live: LiveHistory;
}

const UNIT_KEY = "atlas-unit";
const initial: State = {
  unit: "kg",
  live: { status: "loading", page: 0, pageCount: null },
};

let state = initial;
let unitChosen = false;
let loading = false;
const listeners = new Set<() => void>();

function update(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!unitChosen) {
    const saved = readSavedUnit();
    if (saved) {
      unitChosen = true;
      if (saved !== state.unit) {
        update({ unit: saved });
      }
    }
  }
  return () => {
    listeners.delete(listener);
  };
}

export function useAtlasStore(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}

export function setUnit(unit: Unit) {
  unitChosen = true;
  try {
    localStorage.setItem(UNIT_KEY, unit);
  } catch {
    // Private windows can refuse storage; the choice still holds for this visit.
  }
  update({ unit });
}

function readSavedUnit(): Unit | null {
  try {
    const value = localStorage.getItem(UNIT_KEY);
    return value === "kg" || value === "lb" ? value : null;
  } catch {
    return null;
  }
}

class LoadError extends Error {
  constructor(
    message: string,
    readonly reconnect: boolean,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, {
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new LoadError(
      body?.error ?? "Your training history could not be loaded.",
      response.status === 401,
      response.status === 502,
    );
  }
  return (await response.json()) as T;
}

const PARALLEL_PAGES = 4;

/** One lost page out of hundreds should not cost the whole history. */
async function getPage<T>(path: string): Promise<T> {
  try {
    return await getJson<T>(path);
  } catch (error) {
    if (error instanceof LoadError && !error.retryable) {
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    return getJson<T>(path);
  }
}

export async function loadPages<T>(
  path: string,
  onProgress: (done: number, pageCount: number) => void = () => {},
): Promise<T[]> {
  type Result = { pageCount: number; items: T[] };
  // The first page goes alone, because it may have to refresh the sign-in.
  const first = await getPage<Result>(`${path}?page=1`);
  const pages: T[][] = [first.items];
  let next = 2;
  let done = 1;
  onProgress(done, first.pageCount);
  let failed = false;
  const worker = async () => {
    while (!failed && next <= first.pageCount) {
      const page = next;
      next += 1;
      try {
        pages[page - 1] = (await getPage<Result>(`${path}?page=${page}`)).items;
      } catch (error) {
        // Without this the other workers would report progress over the error message.
        failed = true;
        throw error;
      }
      done += 1;
      if (!failed) {
        onProgress(done, first.pageCount);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_PAGES }, worker));
  return pages.flat();
}

/**
 * Loads the connected athlete's history page by page, so a long one shows
 * progress instead of hitting a server time limit. Kept in memory only.
 */
export async function loadLiveHistory({ retry = false } = {}): Promise<void> {
  if (loading || (state.live.status !== "loading" && !retry)) {
    return;
  }
  loading = true;
  update({ live: { status: "loading", page: 0, pageCount: null } });
  try {
    const workouts = await loadPages<HevyWorkout>(
      "/api/hevy/workouts",
      (page, pageCount) => update({ live: { status: "loading", page, pageCount } }),
    );
    const templates =
      workouts.length > 0
        ? await loadPages<ExerciseTemplateInfo>("/api/hevy/templates")
        : [];

    if (!unitChosen) {
      // The unit is a nicety: without the profile permission it stays kg.
      const profile = await getJson<{ unit: Unit }>("/api/hevy/profile").catch(
        () => null,
      );
      if (profile && !unitChosen) {
        update({ unit: profile.unit });
      }
    }

    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    update({
      live: {
        status: "ready",
        workouts: normalizeWorkouts(
          workouts,
          new Map(templates.map((template) => [template.id, template])),
          timeZone,
        ),
      },
    });
  } catch (error) {
    update({
      live: {
        status: "error",
        message:
          error instanceof LoadError
            ? error.message
            : "We lost the connection while loading your history. Try again.",
        reconnect: error instanceof LoadError && error.reconnect,
      },
    });
  } finally {
    loading = false;
  }
}
