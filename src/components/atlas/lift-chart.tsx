import type { Lift } from "@/lib/atlas/atlas";
import { formatEstimate, toUnit, type Unit } from "@/lib/atlas/format";
import { TREND_DAYS, trendAt, type LiftSession, type Plateau } from "@/lib/atlas/lifts";
import { fraction, valueTicks, type Range } from "./scale";

export const LIFT_CHART_HEIGHT = 208;
const TOP = 30;
const BOTTOM = 10;
const ROW = 46;

export function weeksOf(plateau: Pick<Plateau, "from" | "to">): number {
  return Math.round((plateau.to - plateau.from) / 7);
}

export function inRange(sessions: LiftSession[], range: Range): LiftSession[] {
  return sessions.filter(({ day }) => day >= range.from && day <= range.to);
}

/** The rolling estimate as line segments; it stops when the lift is left alone. */
function trendPaths(
  lift: Lift,
  range: Range,
  x: (day: number) => number,
  y: (kg: number) => number,
) {
  const paths: string[] = [];
  let points: string[] = [];
  const close = () => {
    if (points.length > 1) {
      paths.push(`M${points.join("L")}`);
    }
    points = [];
  };
  const step = Math.max(1, Math.round((range.to - range.from) / 400));
  for (let day = range.from; day <= range.to; day += step) {
    const value = trendAt(lift.sessions, day);
    if (value === null) {
      close();
    } else {
      points.push(`${x(day).toFixed(1)} ${y(value).toFixed(1)}`);
    }
  }
  close();
  return paths;
}

function valueSpan(lift: Lift, range: Range): [number, number] | null {
  // Reaching back one window keeps the line on the chart when a range starts late.
  const values = lift.sessions
    .filter(({ day }) => day > range.from - TREND_DAYS && day <= range.to)
    .map((session) => session.e1rmKg);
  return values.length > 0 ? [Math.min(...values), Math.max(...values)] : null;
}

export function LiftChart({
  lift,
  range,
  width,
  unit,
}: {
  lift: Lift;
  range: Range;
  width: number;
  unit: Unit;
}) {
  const span = valueSpan(lift, range);
  if (!span) {
    return <p className="track-empty">No sessions of this lift in this block.</p>;
  }
  const ticks = valueTicks(toUnit(span[0], unit), toUnit(span[1], unit));
  const low = ticks[0]!;
  const high = ticks.at(-1)!;
  const scaleY = (value: number) =>
    LIFT_CHART_HEIGHT -
    BOTTOM -
    ((value - low) / (high - low)) * (LIFT_CHART_HEIGHT - TOP - BOTTOM);
  const x = (day: number) => fraction(range, day + 0.5) * width;
  const y = (kg: number) => scaleY(toUnit(kg, unit));

  return (
    <svg
      aria-hidden="true"
      height={LIFT_CHART_HEIGHT}
      style={{ display: "block", width: "100%" }}
      viewBox={`0 0 ${width} ${LIFT_CHART_HEIGHT}`}
    >
      {lift.plateaus
        .filter((plateau) => plateau.to >= range.from && plateau.from <= range.to)
        .map((plateau) => {
          const left = Math.max(0, x(plateau.from));
          const right = Math.min(width, x(plateau.to));
          const text = `${weeksOf(plateau)} weeks stuck`;
          const roomy = right - left > text.length * 6.4 + 10;
          return (
            <g key={plateau.from}>
              <rect
                className="plateau-zone"
                height={LIFT_CHART_HEIGHT - TOP + 12 - BOTTOM}
                width={Math.max(2, right - left)}
                x={left}
                y={TOP - 12}
              />
              <line
                className="plateau-level"
                x1={left}
                x2={right}
                y1={y(plateau.levelKg)}
                y2={y(plateau.levelKg)}
              />
              <text
                className="plateau-label"
                textAnchor={left > width - 90 ? "end" : "start"}
                x={left > width - 90 ? right : left + 2}
                y={TOP - 18}
              >
                {roomy ? text : right - left > 26 ? `${weeksOf(plateau)} wk` : ""}
              </text>
            </g>
          );
        })}
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            className="grid-line"
            x1="0"
            x2={width}
            y1={scaleY(tick)}
            y2={scaleY(tick)}
          />
          <text
            className="tick-label"

            x="2"
            y={scaleY(tick) - 3}
          >
            {tick}
          </text>
        </g>
      ))}
      {inRange(lift.sessions, range).map((session) => (
        <circle
          className="session-dot"
          cx={x(session.day)}
          cy={y(session.e1rmKg)}
          key={session.day}
          r="2"
        />
      ))}
      {trendPaths(lift, range, x, y).map((path) => (
        <path className="trend-line" d={path} key={path.slice(0, 16)} />
      ))}
    </svg>
  );
}

/** A lift on its own scale: the shape and the stuck stretches, no axis. */
export function LiftSpark({
  lift,
  range,
  width,
}: {
  lift: Lift;
  range: Range;
  width: number;
}) {
  const span = valueSpan(lift, range);
  const [low, high] = span ?? [0, 1];
  const x = (day: number) => fraction(range, day + 0.5) * width;
  const y = (kg: number) =>
    ROW - 8 - ((kg - low) / Math.max(1, high - low)) * (ROW - 16);
  return (
    <svg
      aria-hidden="true"
      height={ROW}
      style={{ display: "block", width: "100%" }}
      viewBox={`0 0 ${width} ${ROW}`}
    >
      {lift.plateaus
        .filter((plateau) => plateau.to >= range.from && plateau.from <= range.to)
        .map((plateau) => (
          <rect
            className="plateau-zone"
            height={ROW - 6}
            key={plateau.from}
            width={Math.max(
              2,
              Math.min(width, x(plateau.to)) - Math.max(0, x(plateau.from)),
            )}
            x={Math.max(0, x(plateau.from))}
            y="3"
          />
        ))}
      {trendPaths(lift, range, x, y).map((path) => (
        <path
          className="trend-line trend-line--thin"
          d={path}
          key={path.slice(0, 16)}
        />
      ))}
    </svg>
  );
}

export function describePlateau(plateau: Plateau, unit: Unit): string {
  const verb = plateau.trend === "slipping" ? "slipping from" : "stuck at";
  return `${verb} ${formatEstimate(plateau.levelKg, unit)}`;
}
