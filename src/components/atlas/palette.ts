/** Map-style classes: the same load always gets the same color, at any date. */
export interface LoadClass {
  label: string;
  fill: string;
}

export const LOAD_CLASSES: LoadClass[] = [
  { label: "None", fill: "#f4efe1" },
  { label: "Under 5", fill: "#fbd3ba" },
  { label: "5 to 10", fill: "#f3a27f" },
  { label: "10 to 15", fill: "#dd6a4f" },
  { label: "15 to 20", fill: "#b0303b" },
  { label: "20 or more", fill: "#6d1130" },
];

export const CHANGE_CLASSES: LoadClass[] = [
  { label: "Half or less", fill: "#2a6592" },
  { label: "Below", fill: "#96bed6" },
  { label: "Usual", fill: "#ebe7dc" },
  { label: "Above", fill: "#f0b08a" },
  { label: "Half more or higher", fill: "#c04c30" },
];

export type HeatMode = "load" | "change";

export function classesFor(mode: HeatMode): LoadClass[] {
  return mode === "load" ? LOAD_CLASSES : CHANGE_CLASSES;
}

/** `average` is the weekly average over the whole history. */
export function heatFill(mode: HeatMode, sets: number, average: number): string {
  if (mode === "load") {
    const index = sets <= 0 ? 0 : Math.min(5, 1 + Math.floor(sets / 5));
    return LOAD_CLASSES[index]!.fill;
  }
  if (average <= 0) {
    return LOAD_CLASSES[0]!.fill;
  }
  const change = sets / average - 1;
  const index =
    change <= -0.5 ? 0 : change < -0.15 ? 1 : change <= 0.15 ? 2 : change < 0.5 ? 3 : 4;
  return CHANGE_CLASSES[index]!.fill;
}

export const BAND_FILLS = ["#2a4b9b", "#1b9e8a", "#d98e04"] as const;
