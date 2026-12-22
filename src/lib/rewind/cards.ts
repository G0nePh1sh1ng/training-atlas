import { formatDay } from "./dates";
import { drawDisc, GROUP_COLORS, GROUP_LABELS } from "./disc";
import {
  formatCount,
  formatEstimate,
  formatWeight,
  plural,
  toUnit,
  type Unit,
} from "./format";
import { GROUPS, type YearReview } from "./types";

export const CARD_SIZES = {
  story: { label: "Story", width: 1080, height: 1920 },
  post: { label: "Post", width: 1080, height: 1350 },
} as const;
export type CardSize = keyof typeof CARD_SIZES;

export type CardDesign = "plate" | "record" | "numbers";
export type CardStat = "workouts" | "volume" | "records" | "hours" | "sets";

export const CARD_STATS: Array<{ id: CardStat; label: string }> = [
  { id: "workouts", label: "Workouts" },
  { id: "records", label: "Records" },
  { id: "volume", label: "Total lifted" },
  { id: "sets", label: "Working sets" },
  { id: "hours", label: "Hours trained" },
];

export interface CardOptions {
  design: CardDesign;
  size: CardSize;
  name: string;
  stats: CardStat[];
  unit: Unit;
  sample: boolean;
  fontFamily: string;
}

const CHALK = "#f4f3ee";
const RUBBER = "#101113";
const GREEN = "#0a6b3b";
const MARGIN = 84;

/** Designs this year has the data for. */
export function availableDesigns(review: YearReview): CardDesign[] {
  return review.standoutRecord ? ["plate", "record", "numbers"] : ["plate", "numbers"];
}

export function drawCard(
  context: CanvasRenderingContext2D,
  review: YearReview,
  options: CardOptions,
): void {
  const { width, height } = CARD_SIZES[options.size];
  const green = options.design === "numbers";
  context.fillStyle = green ? GREEN : RUBBER;
  context.fillRect(0, 0, width, height);
  context.textBaseline = "alphabetic";

  const text = createWriter(context, options.fontFamily);
  const owner = options.name.trim();
  // Story apps cover the top and bottom of the frame with their own controls.
  const top = options.size === "story" ? 250 : 96;
  const bottom = height - (options.size === "story" ? 230 : 84);

  if (options.design === "plate") {
    drawPlateCard(context, text, review, options, { top, bottom, width, owner });
  } else if (options.design === "record") {
    drawRecordCard(context, text, review, options, { top, bottom, width, owner });
  } else {
    drawNumbersCard(text, review, options, { top, bottom, width, owner });
  }

  text("Rewind", MARGIN, bottom, { size: 38, weight: 800 });
  text(
    options.sample ? "Sample data" : `Training log, ${review.year}`,
    width - MARGIN,
    bottom,
    { size: 30, weight: 500, align: "right", alpha: 0.72 },
  );
}

interface Frame {
  top: number;
  bottom: number;
  width: number;
  owner: string;
}

function drawPlateCard(
  context: CanvasRenderingContext2D,
  text: Writer,
  review: YearReview,
  options: CardOptions,
  { top, bottom, width, owner }: Frame,
) {
  const stats = statValues(review, options);
  text(owner ? `${owner}'s lifting year` : "My lifting year", MARGIN, top + 40, {
    size: 104,
    weight: 800,
    max: width - MARGIN * 2,
  });

  const statsTop = bottom - (stats.length > 0 ? 210 : 70);
  const space = statsTop - 90 - (top + 90);
  const radius = Math.min(width / 2 - 56, space / 2);
  const cy = top + 90 + space / 2;
  drawDisc(context, review, {
    cx: width / 2,
    cy,
    radius,
    upTo: review.lastIndex,
    fontFamily: options.fontFamily,
  });
  text(String(review.year), width / 2, cy + radius * 0.07, {
    size: radius * 0.2,
    weight: 800,
    align: "center",
  });

  // Colour key, centred under the plate.
  const groups = GROUPS.filter((group) => review.groupSets[group] > 0);
  const spacing = 170;
  groups.forEach((group, index) => {
    const x = width / 2 + (index - (groups.length - 1) / 2) * spacing;
    context.fillStyle = GROUP_COLORS[group];
    context.fillRect(x - 58, statsTop - 62, 22, 22);
    text(GROUP_LABELS[group], x - 24, statsTop - 41, { size: 28, weight: 500 });
  });

  const column = (width - MARGIN * 2) / Math.max(1, stats.length);
  stats.forEach((stat, index) => {
    const x = MARGIN + column * index;
    text(stat.value, x, statsTop + 66, { size: 62, weight: 800, max: column - 24 });
    text(stat.label, x, statsTop + 108, {
      size: 28,
      weight: 500,
      alpha: 0.75,
      max: column - 24,
    });
  });
}

function drawRecordCard(
  context: CanvasRenderingContext2D,
  text: Writer,
  review: YearReview,
  options: CardOptions,
  { top, bottom, width, owner }: Frame,
) {
  const pr = review.standoutRecord;
  const lift = review.standout;
  if (!pr || !lift || pr.weightKg === null) {
    return;
  }
  const middle = (top + bottom) / 2;
  const lights = middle - 330;
  [-1, 0, 1].forEach((offset) => {
    const x = width / 2 + offset * 250;
    const glow = context.createRadialGradient(x, lights, 60, x, lights, 210);
    glow.addColorStop(0, "rgb(244 243 238 / 34%)");
    glow.addColorStop(1, "rgb(244 243 238 / 0%)");
    context.fillStyle = glow;
    context.fillRect(x - 210, lights - 210, 420, 420);
    context.beginPath();
    context.arc(x, lights, 88, 0, Math.PI * 2);
    context.fillStyle = CHALK;
    context.fill();
  });

  const max = width - MARGIN * 2;
  text(pr.liftName, width / 2, middle - 60, {
    size: 60,
    weight: 600,
    align: "center",
    max,
  });
  text(formatWeight(pr.weightKg, options.unit), width / 2, middle + 150, {
    size: 230,
    weight: 800,
    align: "center",
    max,
  });
  text(`for ${plural(pr.reps, "rep")}`, width / 2, middle + 245, {
    size: 68,
    weight: 600,
    align: "center",
  });
  text(
    `${owner ? `${owner}'s` : "My"} record of ${review.year}, ${formatDay(pr.day)}`,
    width / 2,
    middle + 355,
    { size: 38, weight: 500, align: "center", alpha: 0.78, max },
  );
  text(
    `Estimated max up ${formatEstimate(lift.gainKg, options.unit)} this year`,
    width / 2,
    middle + 410,
    { size: 38, weight: 500, align: "center", alpha: 0.78, max },
  );
}

function drawNumbersCard(
  text: Writer,
  review: YearReview,
  options: CardOptions,
  { top, bottom, width, owner }: Frame,
) {
  text(owner ? `${owner}'s ${review.year}` : `My ${review.year}`, MARGIN, top + 40, {
    size: 64,
    weight: 700,
    max: width - MARGIN * 2,
  });
  const stats = statValues(review, options);
  const from = top + 110;
  const row = Math.min(300, (bottom - 100 - from) / Math.max(1, stats.length));
  stats.forEach((stat, index) => {
    const y = from + row * index;
    text(stat.value, MARGIN, y + row * 0.58, {
      size: row * 0.6,
      weight: 800,
      max: width - MARGIN * 2,
    });
    text(stat.label, MARGIN, y + row * 0.79, {
      size: row * 0.15,
      weight: 500,
      alpha: 0.85,
    });
  });
}

function statValues(
  review: YearReview,
  { stats, unit }: CardOptions,
): Array<{ value: string; label: string }> {
  const { totals } = review;
  const all: Record<CardStat, { value: string; label: string }> = {
    workouts: {
      value: formatCount(totals.workouts),
      label: totals.workouts === 1 ? "workout" : "workouts",
    },
    records: {
      value: formatCount(review.prs.length),
      label: review.prs.length === 1 ? "personal record" : "personal records",
    },
    volume: {
      value: formatCount(toUnit(totals.volumeKg, unit)),
      label: `${unit} lifted`,
    },
    sets: { value: formatCount(totals.sets), label: "working sets" },
    hours: { value: formatCount(totals.minutes / 60), label: "hours trained" },
  };
  return CARD_STATS.filter(({ id }) => stats.includes(id)).map(({ id }) => all[id]);
}

interface TextStyle {
  size: number;
  weight: number;
  align?: CanvasTextAlign;
  alpha?: number;
  /** Shrinks the type until it fits this width. */
  max?: number;
}
type Writer = (value: string, x: number, y: number, style: TextStyle) => void;

function createWriter(context: CanvasRenderingContext2D, family: string): Writer {
  return (value, x, y, { size, weight, align = "left", alpha = 1, max }) => {
    const stretch = weight >= 700 ? "expanded " : "";
    context.font = `${weight} ${stretch}${size}px ${family}`;
    const measured = context.measureText(value).width;
    if (max && measured > max) {
      context.font = `${weight} ${stretch}${(size * max) / measured}px ${family}`;
    }
    context.textAlign = align;
    context.globalAlpha = alpha;
    context.fillStyle = CHALK;
    context.fillText(value, x, y);
    context.globalAlpha = 1;
  };
}
