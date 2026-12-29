import { bandsBetween, WINDOW_DAYS, type Slice } from "@/lib/atlas/atlas";
import { BAND_FILLS } from "./palette";
import { fraction, type Range } from "./scale";

const HEIGHT = 84;

/** Share of sets in each rep band over the four weeks up to each week's end. */
export function IdentityChart({
  slice,
  range,
  width,
}: {
  slice: Slice;
  range: Range;
  width: number;
}) {
  // Weeks without any sets break the areas, so a layoff shows as a gap.
  const runs: Array<Array<{ x: number; shares: number[] }>> = [[]];
  for (let from = range.from; from <= range.to; from += 7) {
    const to = Math.min(range.to, from + 6);
    const bands = bandsBetween(slice, Math.max(range.from, to - WINDOW_DAYS + 1), to);
    const total = bands[0] + bands[1] + bands[2];
    if (total === 0) {
      if (runs.at(-1)!.length > 0) {
        runs.push([]);
      }
      continue;
    }
    const shares = bands.map((sets) => sets / total);
    const run = runs.at(-1)!;
    if (run.length === 0) {
      run.push({ x: fraction(range, from) * width, shares });
    }
    run.push({ x: fraction(range, to + 1) * width, shares });
  }

  return (
    <svg
      aria-hidden="true"
      height={HEIGHT}
      preserveAspectRatio="none"
      style={{ display: "block", width: "100%" }}
      viewBox={`0 0 ${width} ${HEIGHT}`}
    >
      {runs
        .filter((run) => run.length > 0)
        .map((run) =>
          BAND_FILLS.map((fill, band) => {
            const edge = (count: number) =>
              run.map(({ x, shares }) => {
                const share = shares
                  .slice(0, count)
                  .reduce((sum, value) => sum + value, 0);
                return `${x.toFixed(1)} ${(HEIGHT * (1 - share)).toFixed(1)}`;
              });
            const path = `M${edge(band).join("L")}L${edge(band + 1)
              .reverse()
              .join("L")}Z`;
            return (
              <path d={path} fill={fill} key={`${run[0]!.x}-${band}`} stroke="#fff" />
            );
          }),
        )}
    </svg>
  );
}
