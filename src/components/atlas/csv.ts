import { bandsBetween, muscleSets, type History, type Slice } from "@/lib/atlas/atlas";
import { BANDS } from "@/lib/atlas/bands";
import { dayFromNumber } from "@/lib/atlas/dates";
import { MUSCLES } from "@/lib/atlas/muscles";
import type { Range } from "./scale";

/** One row per week: sets per muscle and per rep band, as filtered on screen. */
export function weeklyCsv(history: History, slice: Slice, range: Range): string {
  const header = [
    "week_start",
    ...MUSCLES.map((muscle) => `${muscle}_sets`),
    ...BANDS.map((band) => `${band}_band_sets`),
  ];
  const rows: string[] = [header.join(",")];
  for (let week = 0; week < history.weekCount; week += 1) {
    const monday = history.start + week * 7;
    if (monday + 6 < range.from || monday > range.to) {
      continue;
    }
    // Weeks cut by a block's edge only count the days inside it.
    const from = Math.max(monday, range.from);
    const to = Math.min(monday + 6, range.to);
    rows.push(
      [
        dayFromNumber(monday),
        ...MUSCLES.map((_, muscle) => muscleSets(slice, muscle, from, to)),
        ...bandsBetween(slice, from, to),
      ].join(","),
    );
  }
  return `${rows.join("\n")}\n`;
}

export function downloadCsv(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
