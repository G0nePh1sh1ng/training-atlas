/** Heavy to light, in fixed order everywhere. */
export const BANDS = ["strength", "hypertrophy", "endurance"] as const;
export type Band = (typeof BANDS)[number];
export type BandCounts = [number, number, number];
export type Identity = Band | "mixed" | "none";

export const BAND_LABELS: Record<Band, { name: string; range: string }> = {
  strength: { name: "Strength", range: "1 to 5 reps" },
  hypertrophy: { name: "Hypertrophy", range: "6 to 12 reps" },
  endurance: { name: "Endurance", range: "13+ reps" },
};

export const IDENTITY_LABELS: Record<Identity, string> = {
  strength: "Strength",
  hypertrophy: "Hypertrophy",
  endurance: "Endurance",
  mixed: "Mixed",
  none: "No sets",
};

export function bandIndex(reps: number): 0 | 1 | 2 {
  return reps <= 5 ? 0 : reps <= 12 ? 1 : 2;
}

/** The band holding at least half of the sets, or mixed when none does. */
export function identityOf(counts: readonly number[]): Identity {
  const total = counts.reduce((sum, value) => sum + value, 0);
  if (total === 0) {
    return "none";
  }
  const top = counts.indexOf(Math.max(...counts));
  return counts[top]! / total >= 0.5 ? BANDS[top]! : "mixed";
}
