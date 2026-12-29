import type { TrainingSet } from "./types";

/** Epley drifts badly on long sets, so only sets of 1 to 12 reps are estimated. */
export const MAX_ESTIMATE_REPS = 12;
/** The trend line is the best estimate in this many days, the shown day included. */
export const TREND_DAYS = 28;
/** Away from a lift for longer than this, and its next session starts a fresh run. */
export const LIFT_GAP_DAYS = 21;
export const PLATEAU_MIN_DAYS = 56;
export const PLATEAU_MIN_SESSIONS = 8;
/** A new high has to beat the old one by half a percent, which clears rounding. */
export const PLATEAU_MARGIN = 0.005;
/** The stretch before a breakthrough that is compared with the rest of the plateau. */
export const RUN_UP_DAYS = 42;
/** Losing more than 1% a month is slipping rather than holding. */
const SLIPPING_PER_MONTH = -0.01;

/** One session of one lift: its best set by estimated max. Days are epoch day numbers. */
export interface LiftSession {
  day: number;
  e1rmKg: number;
  weightKg: number;
  reps: number;
  sets: number;
  avgReps: number;
}

export interface PlateauPhase {
  setsPerWeek: number;
  avgReps: number;
}

export interface Plateau {
  liftKey: string;
  liftName: string;
  /** Day of the high that was not beaten. */
  from: number;
  /** Day it was beaten, or the last session before the run stopped. */
  to: number;
  levelKg: number;
  sessions: number;
  trend: "flat" | "slipping";
  /** broken: beaten. ended: training of the lift paused. open: still going. */
  outcome: "broken" | "ended" | "open";
  during: PlateauPhase;
  /** The six weeks before the breakthrough, for broken plateaus with enough data. */
  runUp: PlateauPhase | null;
}

export function estimateOneRepMax(weightKg: number, reps: number): number | null {
  if (
    !Number.isFinite(weightKg) ||
    weightKg <= 0 ||
    !Number.isInteger(reps) ||
    reps < 1 ||
    reps > MAX_ESTIMATE_REPS
  ) {
    return null;
  }
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

export function bestSession(day: number, sets: TrainingSet[]): LiftSession | null {
  let best: { e1rmKg: number; weightKg: number; reps: number } | null = null;
  let count = 0;
  let reps = 0;
  for (const set of sets) {
    if (set.type === "warmup" || !set.reps || set.reps < 1) {
      continue;
    }
    count += 1;
    reps += set.reps;
    const e1rmKg = estimateOneRepMax(set.weightKg ?? 0, set.reps);
    if (e1rmKg !== null && (!best || e1rmKg > best.e1rmKg)) {
      best = { e1rmKg, weightKg: set.weightKg!, reps: set.reps };
    }
  }
  return best ? { day, ...best, sets: count, avgReps: reps / count } : null;
}

/** Joins two entries of the same lift on the same day. */
export function mergeSessions(left: LiftSession, right: LiftSession): LiftSession {
  const best = right.e1rmKg > left.e1rmKg ? right : left;
  const sets = left.sets + right.sets;
  return {
    ...best,
    sets,
    avgReps: (left.avgReps * left.sets + right.avgReps * right.sets) / sets,
  };
}

/** Best estimate in the trailing window, or null when the lift was not trained in it. */
export function trendAt(sessions: LiftSession[], day: number): number | null {
  let best: number | null = null;
  for (let index = lastIndexAt(sessions, day); index >= 0; index -= 1) {
    const session = sessions[index]!;
    if (session.day <= day - TREND_DAYS) {
      break;
    }
    best = Math.max(best ?? 0, session.e1rmKg);
  }
  return best;
}

/** Index of the last session on or before `day`, or -1. */
export function lastIndexAt(sessions: LiftSession[], day: number): number {
  let low = 0;
  let high = sessions.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sessions[middle]!.day <= day) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low - 1;
}

export function findPlateaus(
  lift: { key: string; name: string },
  sessions: LiftSession[],
  /** Last day of the whole log: a run that reaches it is still open. */
  lastDay: number,
): Plateau[] {
  const plateaus: Plateau[] = [];
  let runStart = 0;
  for (let index = 1; index <= sessions.length; index += 1) {
    const ended =
      index === sessions.length ||
      sessions[index]!.day - sessions[index - 1]!.day > LIFT_GAP_DAYS;
    if (ended) {
      scanRun(sessions.slice(runStart, index));
      runStart = index;
    }
  }
  return plateaus;

  function scanRun(run: LiftSession[]) {
    let high = 0;
    for (let index = 1; index < run.length; index += 1) {
      if (run[index]!.e1rmKg > run[high]!.e1rmKg * (1 + PLATEAU_MARGIN)) {
        record(run, high, index, "broken");
        high = index;
      }
    }
    const last = run.length - 1;
    const open = lastDay - run[last]!.day <= LIFT_GAP_DAYS;
    record(run, high, last, open ? "open" : "ended");
  }

  function record(
    run: LiftSession[],
    high: number,
    end: number,
    outcome: Plateau["outcome"],
  ) {
    const from = run[high]!.day;
    const to = run[end]!.day;
    // The breakthrough session itself is not part of the plateau.
    const stuck = run.slice(high, outcome === "broken" ? end : end + 1);
    if (to - from < PLATEAU_MIN_DAYS || stuck.length < PLATEAU_MIN_SESSIONS) {
      return;
    }
    const early = stuck.filter((session) => session.day < to - RUN_UP_DAYS);
    const late = stuck.filter((session) => session.day >= to - RUN_UP_DAYS);
    const comparable = outcome === "broken" && early.length >= 4 && late.length >= 4;
    plateaus.push({
      liftKey: lift.key,
      liftName: lift.name,
      from,
      to,
      levelKg: run[high]!.e1rmKg,
      sessions: stuck.length,
      trend: monthlyChange(stuck) < SLIPPING_PER_MONTH ? "slipping" : "flat",
      outcome,
      during: comparable
        ? phase(early, to - RUN_UP_DAYS - from)
        : phase(stuck, to - from),
      runUp: comparable ? phase(late, RUN_UP_DAYS) : null,
    });
  }
}

function phase(sessions: LiftSession[], days: number): PlateauPhase {
  const sets = sessions.reduce((total, session) => total + session.sets, 0);
  const reps = sessions.reduce(
    (total, session) => total + session.avgReps * session.sets,
    0,
  );
  return { setsPerWeek: sets / (Math.max(days, 7) / 7), avgReps: reps / sets };
}

/** Least-squares slope as a share of the mean per 30 days, without the opening high. */
function monthlyChange(sessions: LiftSession[]): number {
  const points = sessions.slice(1);
  const meanDay = mean(points.map((point) => point.day));
  const meanMax = mean(points.map((point) => point.e1rmKg));
  let top = 0;
  let bottom = 0;
  for (const point of points) {
    top += (point.day - meanDay) * (point.e1rmKg - meanMax);
    bottom += (point.day - meanDay) ** 2;
  }
  return bottom === 0 ? 0 : ((top / bottom) * 30) / meanMax;
}

function mean(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}
