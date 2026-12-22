"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { HistorySource } from "@/lib/hevy/source";
import { standingOn } from "@/lib/rewind/analyze";
import { dayNumber, formatDay } from "@/lib/rewind/dates";
import { rotationFor } from "@/lib/rewind/disc";
import {
  formatCount,
  formatEstimate,
  formatWeight,
  plural,
  toUnit,
  type Unit,
} from "@/lib/rewind/format";
import type { PersonalRecord } from "@/lib/rewind/types";
import { Disc } from "./disc";
import { HistoryGate, type RewindContext } from "./history-gate";
import { useReducedMotion } from "./hooks";
import { LiftChart } from "./lift-chart";
import { GroupKey, shortName } from "./scenes";

const PLAY_SECONDS = 26;
const REWIND_SECONDS = 1.8;

export function Timeline({ source }: { source: HistorySource }) {
  return (
    <HistoryGate path="/timeline" source={source}>
      {(context) => (
        <Scrubber
          context={context}
          key={`${context.review.year}-${context.review.workouts[0]?.id}`}
        />
      )}
    </HistoryGate>
  );
}

type Motion = "play" | "rewind" | null;

function Scrubber({ context }: { context: RewindContext }) {
  const { review, unit, controls, href } = context;
  const { firstIndex, lastIndex } = review;
  const dayCount = review.days.length;
  const reduced = useReducedMotion();
  const [position, setPosition] = useState(lastIndex);
  const [motion, setMotion] = useState<Motion>(null);
  const [liftKey, setLiftKey] = useState(review.signature?.key ?? review.lifts[0]?.key);
  const top = useRef<HTMLDivElement>(null);
  const index = Math.round(position);
  const day = review.days[index]!;
  const standing = useMemo(() => standingOn(review, index), [review, index]);
  const today = review.prs.filter((pr) => pr.day === day.day);
  const lift = review.lifts.find((item) => item.key === liftKey);
  const recordDays = useMemo(
    () => review.days.flatMap((cell, at) => (cell.prCount > 0 ? [at] : [])),
    [review],
  );
  const previous = recordDays.findLast((at) => at < index);
  const next = recordDays.find((at) => at > index);

  const atEnd = position >= lastIndex;
  const atStart = position <= firstIndex;
  const moving = motion === "play" ? !atEnd : motion === "rewind" ? !atStart : false;

  useEffect(() => {
    if (!moving) {
      return;
    }
    let frame = 0;
    let before = performance.now();
    const speed =
      motion === "play" ? dayCount / PLAY_SECONDS : -dayCount / REWIND_SECONDS;
    const tick = (now: number) => {
      const elapsed = (now - before) / 1000;
      before = now;
      setPosition((value) =>
        Math.min(lastIndex, Math.max(firstIndex, value + speed * elapsed)),
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving, motion, dayCount, firstIndex, lastIndex]);

  const jump = (target: number) => {
    setMotion(null);
    setPosition(Math.min(dayCount - 1, Math.max(0, target)));
  };

  return (
    <main className="page">
      <div className="page-head">
        <h1>Scrub through {review.year}</h1>
        {controls}
      </div>

      <div className="scrubber" ref={top}>
        <div className="scrubber-plate">
          <div className="playhead" />
          <Disc
            label={`${review.year} plate, turned to ${formatDay(day.day, "long")}. Use the slider below to move through the year.`}
            onTurn={(delta) => {
              setMotion(null);
              setPosition((value) =>
                Math.min(
                  dayCount - 1,
                  Math.max(0, value - (delta / (Math.PI * 2)) * dayCount),
                ),
              );
            }}
            review={review}
            rotation={rotationFor(position, dayCount)}
            upTo={index}
          >
            <span className="hub-value">{standing.prsSoFar}</span>
            <span className="hub-label">
              {standing.prsSoFar === 1 ? "record so far" : "records so far"}
            </span>
          </Disc>
          <GroupKey review={review} />
        </div>

        <div className="scrubber-side">
          <div className="transport">
            <input
              aria-label="Day of the year"
              aria-valuetext={formatDay(day.day, "long")}
              max={dayCount - 1}
              min={0}
              onChange={(event) => jump(Number(event.target.value))}
              step={1}
              type="range"
              value={index}
            />
            <div className="transport-buttons">
              {reduced ? null : (
                <>
                  <button
                    className="button button--quiet"
                    disabled={atStart}
                    onClick={() => setMotion("rewind")}
                    type="button"
                  >
                    Rewind
                  </button>
                  <button
                    className="button"
                    onClick={() => {
                      if (moving) {
                        setMotion(null);
                        return;
                      }
                      if (atEnd) {
                        setPosition(firstIndex);
                      }
                      setMotion("play");
                    }}
                    type="button"
                  >
                    {moving ? "Pause" : "Play the year"}
                  </button>
                </>
              )}
              <button
                className="button button--quiet"
                disabled={previous === undefined}
                onClick={() => previous !== undefined && jump(previous)}
                type="button"
              >
                Previous record
              </button>
              <button
                className="button button--quiet"
                disabled={next === undefined}
                onClick={() => next !== undefined && jump(next)}
                type="button"
              >
                Next record
              </button>
            </div>
          </div>

          <div className="day">
            <h2>{formatDay(day.day, "long")}</h2>
            <p>
              {day.titles.length > 0
                ? `${day.titles.join(", ")}: ${plural(day.totalSets, "working set")}`
                : index > lastIndex
                  ? "Nothing logged yet"
                  : "Rest day"}
            </p>
            <ul className="day-records">
              {today.map((pr) => (
                <li key={pr.id}>
                  <b>{shortName(pr.liftName)}</b> {describeRecord(pr, unit)}
                </li>
              ))}
            </ul>
          </div>

          {standing.bests.length > 0 ? (
            <div className="ladder">
              <h2>Best estimated max by this day</h2>
              {standing.bests.map(({ lift: item, current }) => (
                <button
                  aria-pressed={item.key === liftKey}
                  className="ladder-row"
                  key={item.key}
                  onClick={() => setLiftKey(item.key)}
                  type="button"
                >
                  <span>{shortName(item.name)}</span>
                  <span className="ladder-track">
                    <i
                      style={{
                        transform: `scaleX(${current ? current.e1rmKg / item.best.e1rmKg : 0})`,
                      }}
                    />
                  </span>
                  <span className="ladder-value">
                    {current ? formatEstimate(current.e1rmKg, unit) : "not yet"}
                  </span>
                </button>
              ))}
              <p className="fine">
                {plural(standing.workoutsSoFar, "workout")} and{" "}
                {formatCount(toUnit(standing.volumeSoFarKg, unit))} {unit} lifted so
                far. Full bar means the year&apos;s best.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {lift ? (
        <section className="block">
          <div className="page-head">
            <h2>{lift.name}</h2>
            <label className="field">
              <span>Lift</span>
              <select
                onChange={(event) => setLiftKey(event.target.value)}
                value={lift.key}
              >
                {review.lifts.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <LiftChart
            lift={lift}
            onScrub={jump}
            review={review}
            unit={unit}
            upTo={index}
          />
          <p className="fine">
            Dots are sessions, the line is your best so far. Estimates use the Epley
            formula on working sets of 12 reps or fewer.
          </p>
        </section>
      ) : null}

      <RecordTable
        context={context}
        current={day.day}
        onJump={(pr) => {
          jump(dayNumber(pr.day) - dayNumber(`${review.year}-01-01`));
          if (review.lifts.some((item) => item.key === pr.liftKey)) {
            setLiftKey(pr.liftKey);
          }
          top.current?.scrollIntoView({
            behavior: reduced ? "auto" : "smooth",
            block: "start",
          });
        }}
      />

      <section className="block block--next">
        <h2>Keep the best bit.</h2>
        <Link className="button" href={href("/cards")}>
          Make a card to share
        </Link>
      </section>
    </main>
  );
}

function RecordTable({
  context: { review, unit },
  current,
  onJump,
}: {
  context: RewindContext;
  current: string;
  onJump: (pr: PersonalRecord) => void;
}) {
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const names = useMemo(
    () => [...new Map(review.prs.map((pr) => [pr.liftKey, pr.liftName]))],
    [review],
  );
  const newest = useMemo(
    () =>
      review.prs.filter((pr) => filter === "all" || pr.liftKey === filter).reverse(),
    [review, filter],
  );
  const shown = open ? newest : newest.slice(0, 12);

  if (review.prs.length === 0) {
    return (
      <section className="block">
        <h2>No records yet</h2>
        <p className="fine">
          The first time you log a lift sets its baseline. Beat it, and the record lands
          here.
        </p>
      </section>
    );
  }
  return (
    <section className="block">
      <div className="page-head">
        <h2>Every record of {review.year}</h2>
        <label className="field">
          <span>Show</span>
          <select onChange={(event) => setFilter(event.target.value)} value={filter}>
            <option value="all">All lifts</option>
            {names.map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <table className="records">
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Lift</th>
            <th scope="col">Record</th>
            <th className="records-wide" scope="col">
              Old best stood
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.map((pr) => (
            <tr className={pr.day === current ? "is-current" : undefined} key={pr.id}>
              <td>
                <button
                  aria-label={`Go to ${formatDay(pr.day)}`}
                  onClick={() => onJump(pr)}
                  type="button"
                >
                  {formatDay(pr.day)}
                </button>
              </td>
              <td>{pr.liftName}</td>
              <td>{describeRecord(pr, unit)}</td>
              <td className="records-wide">{plural(pr.daysWaited, "day")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {newest.length > 12 ? (
        <button
          className="button button--quiet"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          {open ? "Show fewer" : `Show all ${newest.length}`}
        </button>
      ) : null}
    </section>
  );
}

function describeRecord(pr: PersonalRecord, unit: Unit): string {
  if (pr.weightKg === null) {
    return `${plural(pr.reps, "rep")}, up from ${pr.previousReps}`;
  }
  const set = `${formatWeight(pr.weightKg, unit)} x ${pr.reps}`;
  return pr.heaviest ? `${set}, heaviest yet` : `${set}, best estimated max`;
}
