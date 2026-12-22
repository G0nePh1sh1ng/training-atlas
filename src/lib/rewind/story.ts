import type { YearReview } from "./types";

export const SCENES = [
  "title",
  "workouts",
  "split",
  "volume",
  "rhythm",
  "signature",
  "record",
  "comeback",
  "pattern",
  "blocks",
  "finale",
] as const;
export type SceneId = (typeof SCENES)[number];

/** Seconds on screen: long enough to read twice, never long enough to wait. */
export const SCENE_SECONDS: Record<SceneId, number> = {
  title: 5,
  workouts: 7,
  split: 9,
  volume: 8,
  rhythm: 8,
  signature: 8,
  record: 8,
  comeback: 8,
  pattern: 9,
  blocks: 9,
  finale: 12,
};

/** Only scenes the data can support. A short history gets a short story. */
export function scenesFor(review: YearReview): SceneId[] {
  const supported: Record<SceneId, boolean> = {
    title: true,
    workouts: true,
    split: review.totals.sets > 0,
    volume: review.totals.volumeKg > 0,
    rhythm: review.totals.workouts >= 6,
    signature: review.signature !== null,
    record: review.standoutRecord !== null,
    comeback: review.gap !== null,
    pattern: review.pattern !== null,
    blocks: review.blocks !== null,
    finale: true,
  };
  return SCENES.filter((scene) => supported[scene]);
}
