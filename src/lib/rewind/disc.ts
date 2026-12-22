import { monthName } from "./dates";
import { GROUPS, type Group, type YearReview } from "./types";

/**
 * Bumper-plate colours, checked for colour-blind separation on the dark surface.
 * Stacking order is fixed (push inside, legs outside), so colour is never the
 * only cue.
 */
export const GROUP_COLORS: Record<Group, string> = {
  push: "#e5383b",
  pull: "#2f7bea",
  legs: "#d9a300",
  other: "#8b8f94",
};

export const GROUP_LABELS: Record<Group, string> = {
  push: "Push",
  pull: "Pull",
  legs: "Legs",
  other: "Other",
};

const INK = "#101113";
const CHALK = "#f4f3ee";
const TAU = Math.PI * 2;

export interface DiscOptions {
  cx: number;
  cy: number;
  radius: number;
  /** Days up to and including this index are lit; later days are ghosted. */
  upTo: number;
  /** Radians added to every angle. Day 0 sits at twelve o'clock when 0. */
  rotation?: number;
  fontFamily: string;
}

export function dayAngle(index: number, dayCount: number): number {
  return (index / dayCount) * TAU;
}

/** Rotation that puts a day under the playhead at twelve o'clock. */
export function rotationFor(index: number, dayCount: number): number {
  return -dayAngle(index + 0.5, dayCount);
}

/** Smallest signed turn between two pointer angles, so a drag never jumps. */
export function angleDelta(from: number, to: number): number {
  let delta = to - from;
  while (delta > Math.PI) {
    delta -= TAU;
  }
  while (delta < -Math.PI) {
    delta += TAU;
  }
  return delta;
}

/** One spoke per day: length is working sets, colour is what was trained. */
export function drawDisc(
  context: CanvasRenderingContext2D,
  review: YearReview,
  { cx, cy, radius, upTo, rotation = 0, fontFamily }: DiscOptions,
): void {
  const count = review.days.length;
  const inner = radius * 0.44;
  const outer = radius * 0.86;
  const maxSets = Math.max(12, ...review.days.map((day) => day.totalSets));
  const step = TAU / count;

  context.save();
  context.translate(cx, cy);
  context.rotate(rotation - Math.PI / 2);

  // The plate itself: rubber, with a machined lip.
  context.beginPath();
  context.arc(0, 0, radius, 0, TAU);
  context.fillStyle = "#191b1e";
  context.fill();
  context.lineWidth = Math.max(1, radius * 0.006);
  context.strokeStyle = "#33373c";
  context.stroke();

  review.days.forEach((day, index) => {
    const from = index * step + step * 0.12;
    const to = (index + 1) * step - step * 0.12;
    const lit = index <= upTo;

    context.globalAlpha = lit ? 0.42 : 0.16;
    wedge(context, inner - radius * 0.018, inner - radius * 0.006, from, to, CHALK);

    context.globalAlpha = lit ? 1 : 0.13;
    let base = inner;
    for (const group of GROUPS) {
      const sets = day.sets[group];
      if (sets === 0) {
        continue;
      }
      const next = base + (sets / maxSets) * (outer - inner);
      wedge(context, base, next, from, to, GROUP_COLORS[group]);
      base = next;
    }

    if (day.prCount > 0 && lit) {
      const angle = (index + 0.5) * step;
      context.beginPath();
      context.arc(
        Math.cos(angle) * radius * 0.92,
        Math.sin(angle) * radius * 0.92,
        radius * (0.007 + 0.0035 * Math.min(3, day.prCount)),
        0,
        TAU,
      );
      context.fillStyle = CHALK;
      context.fill();
    }
  });

  // Month lettering runs around the hub, like the lettering on a plate.
  context.globalAlpha = 1;
  context.fillStyle = "#a9acb0";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `600 ${radius * 0.045}px ${fontFamily}`;
  for (let month = 0; month < 12; month += 1) {
    const first = Math.round(
      (Date.UTC(review.year, month, 1) - Date.UTC(review.year, 0, 1)) / 86_400_000,
    );
    const next = Math.round(
      (Date.UTC(review.year, month + 1, 1) - Date.UTC(review.year, 0, 1)) / 86_400_000,
    );
    const angle = ((first + next) / 2) * step;
    context.save();
    context.rotate(angle);
    context.translate(inner - radius * 0.066, 0);
    context.rotate(Math.PI / 2);
    context.fillText(monthName(month).slice(0, 3), 0, 0);
    context.restore();
  }

  context.beginPath();
  context.arc(0, 0, radius * 0.325, 0, TAU);
  context.fillStyle = INK;
  context.fill();
  context.restore();
}

function wedge(
  context: CanvasRenderingContext2D,
  inner: number,
  outer: number,
  from: number,
  to: number,
  color: string,
): void {
  context.beginPath();
  context.arc(0, 0, outer, from, to);
  context.arc(0, 0, inner, to, from, true);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}
