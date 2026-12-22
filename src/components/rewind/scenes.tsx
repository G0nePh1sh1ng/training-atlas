"use client";

import Link from "next/link";
import {
  dayNumber,
  daysBetween,
  formatDay,
  monthIndex,
  monthName,
  WEEKDAYS,
} from "@/lib/rewind/dates";
import { GROUP_COLORS, GROUP_LABELS } from "@/lib/rewind/disc";
import {
  formatCount,
  formatEstimate,
  formatHour,
  formatWeight,
  plateSize,
  plural,
  toUnit,
} from "@/lib/rewind/format";
import type { SceneId } from "@/lib/rewind/story";
import { GROUPS, type YearReview } from "@/lib/rewind/types";
import { Disc } from "./disc";
import type { RewindContext } from "./history-gate";
import { useProgress } from "./hooks";
import { LiftChart } from "./lift-chart";

export type Tone = "rubber" | "chalk" | "green";

export const SCENE_TONES: Record<SceneId, Tone> = {
  title: "rubber",
  workouts: "chalk",
  split: "rubber",
  volume: "green",
  rhythm: "chalk",
  signature: "rubber",
  record: "rubber",
  comeback: "chalk",
  pattern: "green",
  blocks: "rubber",
  finale: "rubber",
};

interface SceneProps {
  context: RewindContext;
}

export function Scene({
  scene,
  context,
  onReplay,
}: SceneProps & { scene: SceneId; onReplay: () => void }) {
  switch (scene) {
    case "title":
      return <TitleScene context={context} />;
    case "workouts":
      return <WorkoutsScene context={context} />;
    case "split":
      return <SplitScene context={context} />;
    case "volume":
      return <VolumeScene context={context} />;
    case "rhythm":
      return <RhythmScene context={context} />;
    case "signature":
      return <SignatureScene context={context} />;
    case "record":
      return <RecordScene context={context} />;
    case "comeback":
      return <ComebackScene context={context} />;
    case "pattern":
      return <PatternScene context={context} />;
    case "blocks":
      return <BlocksScene context={context} />;
    case "finale":
      return <FinaleScene context={context} onReplay={onReplay} />;
  }
}

function Layout({
  title,
  note,
  children,
}: {
  title: React.ReactNode;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="scene">
      <h1 className="scene-title rise">{title}</h1>
      <div className="scene-figure rise rise--2">{children}</div>
      {note ? <p className="scene-note rise rise--3">{note}</p> : null}
    </section>
  );
}

function CountUp({ value }: { value: number }) {
  const progress = useProgress(1400, 250);
  return (
    <>
      <span aria-hidden="true">{formatCount(value * progress)}</span>
      <span className="sr-only">{formatCount(value)}</span>
    </>
  );
}

function discLabel(review: YearReview): string {
  return `Your ${review.year} as a weight plate: one spoke per day, ${plural(review.totals.activeDays, "training day")} and ${plural(review.prs.length, "personal record")}.`;
}

function TitleScene({ context: { review } }: SceneProps) {
  const progress = useProgress(3400);
  return (
    <section className="scene scene--center">
      <div className="scene-disc">
        <Disc
          label={discLabel(review)}
          review={review}
          rotation={(1 - progress) * Math.PI * 5}
          upTo={progress * review.lastIndex}
        >
          <span className="hub-value">{review.year}</span>
        </Disc>
      </div>
      <h1 className="scene-title rise">Your {review.year}, rewound.</h1>
    </section>
  );
}

function WorkoutsScene({ context: { review } }: SceneProps) {
  const first = review.days[review.firstIndex]!.day;
  const last = review.days[review.lastIndex]!.day;
  const weeks = Math.max(1, (daysBetween(first, last) + 1) / 7);
  return (
    <Layout
      note={
        weeks >= 2
          ? `From ${formatDay(first)} to ${formatDay(last)}, that is ${(review.totals.workouts / weeks).toFixed(1)} workouts a week.`
          : undefined
      }
      title={
        <>
          You showed up <CountUp value={review.totals.workouts} />{" "}
          {review.totals.workouts === 1 ? "time" : "times"}.
        </>
      }
    >
      <div
        aria-label={`Attendance card: ${plural(review.totals.activeDays, "training day")} marked`}
        className="attendance"
        role="img"
      >
        {Array.from({ length: 12 }, (_, month) => (
          <div className="attendance-row" key={month}>
            <span>{monthName(month).slice(0, 3)}</span>
            {review.days
              .filter((day) => monthIndex(day.day) === month)
              .map((day, index) => (
                <i
                  className={day.titles.length > 0 ? "is-trained" : undefined}
                  key={day.day}
                  style={{ animationDelay: `${500 + month * 90 + index * 6}ms` }}
                  title={`${formatDay(day.day)}: ${day.titles.join(", ") || "rest"}`}
                />
              ))}
          </div>
        ))}
      </div>
    </Layout>
  );
}

export function GroupKey({ review }: { review: YearReview }) {
  const total = Math.max(1, review.totals.sets);
  return (
    <ul className="group-key">
      {GROUPS.filter((group) => review.groupSets[group] > 0).map((group) => (
        <li key={group}>
          <i style={{ background: GROUP_COLORS[group] }} />
          {GROUP_LABELS[group]}{" "}
          <b>{Math.round((review.groupSets[group] / total) * 100)}%</b>
        </li>
      ))}
    </ul>
  );
}

const GROUP_HUES = {
  push: "red",
  pull: "blue",
  legs: "yellow",
  other: "grey",
} as const;

function SplitScene({ context: { review } }: SceneProps) {
  const progress = useProgress(3000, 400);
  const { drought } = review;
  const top = [...GROUPS].sort(
    (left, right) => review.groupSets[right] - review.groupSets[left],
  )[0]!;
  const share = Math.round((review.groupSets[top] / review.totals.sets) * 100);
  return (
    <Layout
      note={
        drought
          ? `You still trained ${plural(drought.otherWorkouts, "time")} between ${formatDay(drought.from)} and ${formatDay(drought.to)}. Look for the stretch with no ${GROUP_HUES[drought.group]}.`
          : "Each spoke is a day. Longer means more working sets."
      }
      title={
        drought
          ? `${GROUP_LABELS[drought.group]} went missing for ${drought.days} days.`
          : `${GROUP_LABELS[top]} work made up ${share}% of your sets.`
      }
    >
      <div className="split">
        <div className="scene-disc">
          <Disc
            label={discLabel(review)}
            review={review}
            upTo={progress * review.lastIndex}
          >
            <span className="hub-value hub-value--long">
              {formatCount(review.totals.sets)}
            </span>
            <span className="hub-label">working sets</span>
          </Disc>
        </div>
        <GroupKey review={review} />
      </div>
    </Layout>
  );
}

function VolumeScene({ context: { review, unit } }: SceneProps) {
  const total = toUnit(review.totals.volumeKg, unit);
  const months = review.monthly.map((month) => toUnit(month.volumeKg, unit));
  const top = Math.max(...months);
  const topMonth = months.indexOf(top);
  const per = niceStep(top / 12);
  const plate = plateSize(unit);
  return (
    <Layout
      note={`That is the same as picking up a ${plate} ${unit} plate ${formatCount(total / plate)} times. ${monthName(topMonth)} was your heaviest month.`}
      title={
        <>
          You lifted <CountUp value={total} /> {unit}.
        </>
      }
    >
      <div
        aria-label={`Volume by month in ${unit}: ${months
          .map((value, index) => `${monthName(index)} ${formatCount(value)}`)
          .join(", ")}`}
        className="stacks"
        role="img"
      >
        {months.map((value, month) => (
          <div
            className="stack"
            key={month}
            title={`${monthName(month)}: ${formatCount(value)} ${unit}`}
          >
            {month === topMonth ? (
              <span className="stack-value">{formatCount(value)}</span>
            ) : null}
            {Array.from({ length: Math.round(value / per) }, (_, index) => (
              <i
                key={index}
                style={{ animationDelay: `${500 + month * 60 + index * 45}ms` }}
              />
            )).reverse()}
            <span className="stack-month">{monthName(month).slice(0, 1)}</span>
          </div>
        ))}
      </div>
      <p className="figure-key">
        One plate is {formatCount(per)} {unit}
      </p>
    </Layout>
  );
}

function niceStep(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(rough, 1)));
  return [1, 2, 5, 10].map((step) => step * power).find((step) => step >= rough)!;
}

function RhythmScene({ context: { review } }: SceneProps) {
  let best = { weekday: 0, hour: 0, count: 0 };
  let from = 23;
  let to = 0;
  review.rhythm.forEach((hours, weekday) =>
    hours.forEach((count, hour) => {
      if (count > 0) {
        from = Math.min(from, hour);
        to = Math.max(to, hour);
      }
      if (count > best.count) {
        best = { weekday, hour, count };
      }
    }),
  );
  const hours = Array.from({ length: to - from + 1 }, (_, index) => from + index);
  const byDay = review.rhythm.map((row) => row.reduce((sum, count) => sum + count, 0));
  const quietest = byDay.indexOf(Math.min(...byDay));
  const labelEvery = Math.max(1, Math.ceil(hours.length / 6));
  return (
    <Layout
      note={`${plural(best.count, "workout")} started in that hour. ${WEEKDAYS[quietest]} was your quietest day, with ${byDay[quietest]}.`}
      title={`${WEEKDAYS[best.weekday]} at ${formatHour(best.hour)} was your slot.`}
    >
      <div
        aria-label={`Workouts by weekday: ${byDay
          .map((count, index) => `${WEEKDAYS[index]} ${count}`)
          .join(", ")}`}
        className="punch"
        role="img"
        style={{ gridTemplateColumns: `auto repeat(${hours.length}, minmax(0, 1fr))` }}
      >
        {review.rhythm.map((row, weekday) => [
          <span className="punch-day" key={`day-${weekday}`}>
            {WEEKDAYS[weekday]!.slice(0, 3)}
          </span>,
          ...hours.map((hour) => {
            const count = row[hour] ?? 0;
            return (
              <span
                className="punch-cell"
                key={`${weekday}-${hour}`}
                title={`${WEEKDAYS[weekday]} ${formatHour(hour)}: ${plural(count, "workout")}`}
              >
                <i
                  className={
                    weekday === best.weekday && hour === best.hour
                      ? "is-best"
                      : undefined
                  }
                  style={{
                    // Area, not width, carries the count.
                    width: `${count === 0 ? 7 : 16 + 84 * Math.sqrt(count / best.count)}%`,
                    opacity: count === 0 ? 0.25 : 1,
                  }}
                />
              </span>
            );
          }),
        ])}
        <span />
        {hours.map((hour, index) => (
          <span className="punch-hour" key={hour}>
            {index % labelEvery === 0 ? formatHour(hour) : ""}
          </span>
        ))}
      </div>
    </Layout>
  );
}

function SignatureScene({ context: { review, unit } }: SceneProps) {
  const progress = useProgress(2600, 500);
  const lift = review.signature!;
  return (
    <Layout
      note={`Estimated one-rep max: ${formatEstimate(lift.first.e1rmKg, unit)} in your first session of the year, ${formatEstimate(lift.best.e1rmKg, unit)} at your best on ${formatDay(lift.best.day)}.`}
      title={
        <>
          {shortName(lift.name)} was your constant, {plural(lift.sessions, "session")}{" "}
          in.
        </>
      }
    >
      <LiftChart
        height={300}
        lift={lift}
        review={review}
        unit={unit}
        upTo={progress * review.lastIndex}
      />
    </Layout>
  );
}

function RecordScene({ context: { review, unit } }: SceneProps) {
  const pr = review.standoutRecord!;
  const lift = review.standout!;
  return (
    <section className="scene scene--center">
      <div aria-label="Three white lights: good lift" className="lights" role="img">
        <i />
        <i />
        <i />
      </div>
      <p className="record-lift rise rise--late">
        {shortName(pr.liftName)}, {formatDay(pr.day)}
      </p>
      <h1 className="record-value rise rise--late">
        {pr.weightKg !== null ? formatWeight(pr.weightKg, unit) : null}
        <span> x {pr.reps}</span>
      </h1>
      <p className="scene-note rise rise--later">
        Your record of the year. It puts your estimated max at{" "}
        {formatEstimate(lift.best.e1rmKg, unit)}, up {formatEstimate(lift.gainKg, unit)}{" "}
        on your first session of {review.year}.
      </p>
    </section>
  );
}

function ComebackScene({ context: { review } }: SceneProps) {
  const gap = review.gap!;
  const start = dayNumber(`${review.year}-01-01`);
  const from = Math.max(0, dayNumber(gap.from) - start - 27);
  const to = Math.min(review.days.length - 1, dayNumber(gap.to) - start + 29);
  const strip = review.days.slice(from, to + 1);
  const most = Math.max(...strip.map((day) => day.totalSets), 1);
  return (
    <Layout
      note={
        gap.prsAfter > 0
          ? `Within 30 days of coming back you had trained ${plural(gap.workoutsAfter, "time")} and set ${plural(gap.prsAfter, "record")}. The break did not erase the work.`
          : `Within 30 days of coming back you had trained ${plural(gap.workoutsAfter, "time")}. Coming back is the hard part.`
      }
      title={`You were away ${gap.days} days. Then you came back.`}
    >
      <div
        aria-label={`Working sets per day around your break from ${formatDay(gap.from)} to ${formatDay(gap.to)}`}
        className="strip"
        role="img"
      >
        {strip.map((day, index) => (
          <span
            key={day.day}
            title={`${formatDay(day.day)}: ${plural(day.totalSets, "set")}`}
          >
            {day.prCount > 0 ? <b /> : null}
            <i
              style={{
                height: `${(day.totalSets / most) * 82}%`,
                animationDelay: `${400 + index * 18}ms`,
              }}
            />
          </span>
        ))}
      </div>
      <p className="figure-key">
        <span>{formatDay(strip[0]!.day)}</span>
        <span>Bars are working sets. Dots are days with a record.</span>
        <span>{formatDay(strip.at(-1)!.day)}</span>
      </p>
    </Layout>
  );
}

function PatternScene({ context: { review } }: SceneProps) {
  const pattern = review.pattern!;
  const most = Math.max(pattern.busyRate, pattern.quietRate);
  const rows = [
    {
      label: `Weeks with ${pattern.threshold} or more workouts`,
      weeks: pattern.busyWeeks,
      rate: pattern.busyRate,
    },
    {
      label: `Weeks with fewer`,
      weeks: pattern.quietWeeks,
      rate: pattern.quietRate,
    },
  ];
  return (
    <Layout
      note="Counted per workout, so busy weeks get no head start. It is a pattern in your log, not proof of what caused it."
      title={
        {
          busy: "Records came easier in your busier weeks.",
          quiet: "Records came easier in your quieter weeks.",
          even: "Busy week or quiet week, records came at the same pace.",
        }[pattern.verdict]
      }
    >
      <dl className="rates">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>
              {row.label} <span>({row.weeks})</span>
            </dt>
            <dd>
              <i style={{ width: `${(row.rate / most) * 72}%` }} />
              <b>{row.rate.toFixed(2)}</b>
            </dd>
          </div>
        ))}
      </dl>
      <p className="figure-key">Records per workout</p>
    </Layout>
  );
}

function BlocksScene({ context: { review, unit } }: SceneProps) {
  const blocks = review.blocks!;
  const { then, now } = blocks;
  const values = blocks.lifts.flatMap((lift) => [lift.thenKg, lift.nowKg]);
  const low = Math.min(...values) * 0.94;
  const high = Math.max(...values) * 1.04;
  const at = (kg: number) => `${((kg - low) / (high - low)) * 100}%`;
  const improved = blocks.lifts.filter((lift) => lift.nowKg > lift.thenKg).length;
  const stronger = improved > blocks.lifts.length / 2;
  const less = now.workoutsPerWeek < then.workoutsPerWeek * 0.95;
  const more = now.workoutsPerWeek > then.workoutsPerWeek * 1.05;
  const title = stronger
    ? less
      ? "You finished stronger, on fewer workouts."
      : more
        ? "You trained more, and finished stronger."
        : "Same routine, stronger finish."
    : "Your first weeks were your strongest.";
  return (
    <Layout
      note={`${then.workoutsPerWeek.toFixed(1)} workouts and ${formatCount(then.setsPerWeek)} sets a week then. ${now.workoutsPerWeek.toFixed(1)} workouts and ${formatCount(now.setsPerWeek)} sets now.`}
      title={title}
    >
      <div className="dumbbells">
        <p className="dumbbells-key">
          <span>
            <i className="dot dot--then" /> First {blocks.weeks} weeks
          </span>
          <span>
            <i className="dot" /> Last {blocks.weeks} weeks
          </span>
        </p>
        {blocks.lifts.map((lift) => (
          <div className="dumbbell" key={lift.key}>
            <span className="dumbbell-name">{shortName(lift.name)}</span>
            <span className="dumbbell-track">
              <i
                className="dumbbell-bar"
                style={{
                  left: at(Math.min(lift.thenKg, lift.nowKg)),
                  right: `calc(100% - ${at(Math.max(lift.thenKg, lift.nowKg))})`,
                }}
              />
              <i className="dot dot--then" style={{ left: at(lift.thenKg) }} />
              <i className="dot" style={{ left: at(lift.nowKg) }} />
            </span>
            <span className="dumbbell-value">
              {Math.round(toUnit(lift.thenKg, unit))} to{" "}
              {formatEstimate(lift.nowKg, unit)}
            </span>
          </div>
        ))}
        <p className="figure-key">Best estimated one-rep max in each block</p>
      </div>
    </Layout>
  );
}

function FinaleScene({
  context: { review, href, controls },
  onReplay,
}: SceneProps & { onReplay: () => void }) {
  const progress = useProgress(2200);
  return (
    <section className="scene scene--center scene--finale">
      <div className="scene-disc">
        <Disc
          label={discLabel(review)}
          review={review}
          rotation={(1 - progress) * -1.2}
          upTo={review.lastIndex}
        >
          <span className="hub-value">{formatCount(review.prs.length)}</span>
          <span className="hub-label">
            {review.prs.length === 1 ? "record" : "records"}
          </span>
        </Disc>
      </div>
      <h1 className="scene-title rise">That was {review.year}.</h1>
      <div className="actions rise rise--2">
        <Link className="button" href={href("/cards")}>
          Make a card to share
        </Link>
        <Link className="button button--quiet" href={href("/timeline")}>
          Scrub the timeline
        </Link>
        <button className="button button--quiet" onClick={onReplay} type="button">
          Watch again
        </button>
      </div>
      <div className="rise rise--3">{controls}</div>
    </section>
  );
}

/** "Bench Press (Barbell)" reads better as "Bench Press" in a headline. */
export function shortName(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*$/, "") || name;
}
