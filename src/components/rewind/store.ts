"use client";

import { useSyncExternalStore } from "react";
import type { WorkoutEvent } from "@/lib/hevy/types";
import type { Unit } from "@/lib/rewind/format";
import {
  normalizeWorkouts,
  resolveEvents,
  type ExerciseTemplateInfo,
} from "@/lib/rewind/normalize";
import type { TrainingWorkout } from "@/lib/rewind/types";

export type LiveHistory =
  | { status: "loading"; page: number; pageCount: number | null }
  | { status: "ready"; workouts: TrainingWorkout[] }
  | { status: "error"; message: string; reconnect: boolean };

interface State {
  unit: Unit;
  year: number | null;
  live: LiveHistory;
}

const UNIT_KEY = "rewind-unit";
const initial: State = {
  unit: "kg",
  year: null,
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

export function useRewindStore(): State {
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

export function setYear(year: number) {
  update({ year });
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
  ) {
    super(message);
  }
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new LoadError(
      body?.error ?? "Your training history could not be loaded.",
      response.status === 401,
    );
  }
  return (await response.json()) as T;
}

/**
 * Loads the connected athlete's history one page at a time, so a long history
 * shows progress instead of hitting a server time limit. Kept in memory only.
 */
export async function loadLiveHistory({ retry = false } = {}): Promise<void> {
  if (loading || (state.live.status !== "loading" && !retry)) {
    return;
  }
  loading = true;
  update({ live: { status: "loading", page: 0, pageCount: null } });
  try {
    const events: WorkoutEvent[] = [];
    let page = 1;
    let pageCount = 1;
    do {
      const result = await getJson<{ pageCount: number; events: WorkoutEvent[] }>(
        `/api/hevy/history?page=${page}`,
      );
      events.push(...result.events);
      pageCount = result.pageCount;
      update({ live: { status: "loading", page, pageCount } });
      page += 1;
    } while (page <= pageCount);

    const workouts = resolveEvents(events);
    const templates = new Map<string, ExerciseTemplateInfo>();
    if (workouts.length > 0) {
      page = 1;
      do {
        const result = await getJson<{
          pageCount: number;
          templates: ExerciseTemplateInfo[];
        }>(`/api/hevy/templates?page=${page}`);
        result.templates.forEach((template) => templates.set(template.id, template));
        pageCount = result.pageCount;
        page += 1;
      } while (page <= pageCount);
    }

    if (!unitChosen) {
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
        workouts: normalizeWorkouts(workouts, templates, timeZone),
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
