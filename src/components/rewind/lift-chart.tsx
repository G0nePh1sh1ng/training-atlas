"use client";

import { dayNumber, formatDay, monthName } from "@/lib/rewind/dates";
import { formatEstimate, formatWeight, toUnit, type Unit } from "@/lib/rewind/format";
import type { LiftYear, YearReview } from "@/lib/rewind/types";
import { useWidth } from "./hooks";

/** Every session as a dot, the running best as a line. One axis, one lift. */
export function LiftChart({
  lift,
  review,
  unit,
  upTo,
  height = 260,
  onScrub,
}: {
  lift: LiftYear;
  review: YearReview;
  unit: Unit;
  upTo: number;
  height?: number;
  onScrub?: (index: number) => void;
}) {
  const [frame, width] = useWidth<HTMLDivElement>(640);
  const margin = { top: 26, right: 20, bottom: 26, left: 40 };
  const start = dayNumber(`${review.year}-01-01`);
  const last = review.days.length - 1;
  const values = lift.points.map((point) => toUnit(point.e1rmKg, unit));
  const low = Math.min(...values);
  const high = Math.max(...values);
  const step = tickStep(high - low);
  const min = Math.floor((low - step * 0.2) / step) * step;
  const max = Math.ceil((high + step * 0.2) / step) * step;
  const plotWidth = Math.max(10, width - margin.left - margin.right);
  const plotHeight = height - margin.top - margin.bottom;
  const x = (index: number) => margin.left + (index / last) * plotWidth;
  const y = (value: number) =>
    margin.top + plotHeight - ((value - min) / (max - min)) * plotHeight;

  const points = lift.points.map((point) => ({
    ...point,
    index: dayNumber(point.day) - start,
    value: toUnit(point.e1rmKg, unit),
  }));
  const reached = points.filter((point) => point.index <= upTo);
  const line = runningBestPath(
    reached.map((point) => ({ x: x(point.index), value: point.value })),
    y,
  );
  const best = reached.reduce<(typeof reached)[number] | null>(
    (top, point) => (!top || point.value > top.value ? point : top),
    null,
  );
  const ticks = Array.from(
    { length: Math.round((max - min) / step) + 1 },
    (_, index) => min + index * step,
  );
  const labelLeft = best ? x(best.index) > width - 130 : false;
  const monthsShown = width < 520 ? [0, 3, 6, 9] : [0, 2, 4, 6, 8, 10];

  return (
    <div className="lift-chart" ref={frame}>
      <svg
        aria-label={`${lift.name}: estimated one-rep max by session, best ${formatEstimate(lift.best.e1rmKg, unit)} on ${formatDay(lift.best.day)}`}
        height={height}
        onPointerMove={
          onScrub
            ? (event) => {
                if (event.pointerType !== "mouse" && event.buttons === 0) {
                  return;
                }
                const box = event.currentTarget.getBoundingClientRect();
                const ratio = (event.clientX - box.left - margin.left) / plotWidth;
                onScrub(Math.round(Math.min(1, Math.max(0, ratio)) * last));
              }
            : undefined
        }
        role="img"
        width={width}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              className="chart-grid"
              x1={margin.left}
              x2={width - margin.right}
              y1={y(tick)}
              y2={y(tick)}
            />
            <text
              className="chart-text"
              textAnchor="end"
              x={margin.left - 8}
              y={y(tick) + 4}
            >
              {tick}
            </text>
          </g>
        ))}
        {monthsShown.map((month) => (
          <text
            className="chart-text"
            key={month}
            x={x(
              (Date.UTC(review.year, month, 1) - Date.UTC(review.year, 0, 1)) /
                86_400_000,
            )}
            y={height - 6}
          >
            {monthName(month).slice(0, 3)}
          </text>
        ))}
        {onScrub ? (
          <line
            className="chart-playhead"
            x1={x(upTo)}
            x2={x(upTo)}
            y1={margin.top - 8}
            y2={margin.top + plotHeight}
          />
        ) : null}
        {points.map((point) => (
          <circle
            className={point.index <= upTo ? "chart-dot" : "chart-dot chart-dot--later"}
            cx={x(point.index)}
            cy={y(point.value)}
            key={`${point.day}-${point.index}-${point.value}`}
            r={3}
          >
            <title>
              {`${formatDay(point.day)}: ${formatWeight(point.weightKg, unit)} x ${point.reps}, about ${formatEstimate(point.e1rmKg, unit)}`}
            </title>
          </circle>
        ))}
        <path className="chart-line" d={line} />
        {best ? (
          <>
            <circle
              className="chart-best"
              cx={x(best.index)}
              cy={y(best.value)}
              r={6}
            />
            <text
              className="chart-label"
              textAnchor={labelLeft ? "end" : "start"}
              x={x(best.index) + (labelLeft ? -12 : 12)}
              y={y(best.value) - 10}
            >
              {formatEstimate(best.e1rmKg, unit)}
            </text>
          </>
        ) : null}
      </svg>
    </div>
  );
}

function tickStep(range: number): number {
  const rough = Math.max(range, 4) / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((unit) => unit * power).find((step) => step >= rough)!;
}

function runningBestPath(
  points: Array<{ x: number; value: number }>,
  y: (value: number) => number,
): string {
  let running = 0;
  let path = "";
  points.forEach((point, position) => {
    const next = Math.max(running, point.value);
    path +=
      position === 0
        ? `M${point.x},${y(next)}`
        : `H${point.x}${next > running ? `V${y(next)}` : ""}`;
    running = next;
  });
  return path;
}
