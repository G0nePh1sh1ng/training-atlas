"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  averageSets,
  daysSince,
  matchesMuscle,
  muscleSets,
  bandsBetween,
  readAt,
  sliceHistory,
  WINDOW_DAYS,
  type History,
  type Lift,
} from "@/lib/atlas/atlas";
import { BAND_LABELS, BANDS, IDENTITY_LABELS } from "@/lib/atlas/bands";
import type { Block } from "@/lib/atlas/blocks";
import { dayFromNumber, formatDay } from "@/lib/atlas/dates";
import { formatEstimate, formatWeight, plural, type Unit } from "@/lib/atlas/format";
import { lastIndexAt, PLATEAU_MIN_DAYS, trendAt } from "@/lib/atlas/lifts";
import { MUSCLE_LABELS, MUSCLES, muscleIndex, type Muscle } from "@/lib/atlas/muscles";
import { BodyMap } from "./body-map";
import { downloadCsv, weeklyCsv } from "./csv";
import { IdentityChart } from "./identity-chart";
import { describePlateau, inRange, LiftChart, LiftSpark, weeksOf } from "./lift-chart";
import { MuscleMatrix, ROW_HEIGHT } from "./muscle-matrix";
import { BAND_FILLS, classesFor, heatFill, type HeatMode } from "./palette";
import { dayAt, fraction, monthTicks, type Range } from "./scale";
import { useWidth } from "./use-width";

const PLAY_SECONDS = 24;
const LIFT_ROWS = 7;
/** A muscle left alone this long is worth pointing out. */
const QUIET_DAYS = 21;

interface Tip {
  x: number;
  y: number;
  value: string;
  label: string;
}

export function fullDate(day: number): string {
  const text = dayFromNumber(day);
  return `${formatDay(text)}, ${text.slice(0, 4)}`;
}

export function blockName(block: Block): string {
  return block.kind === "break"
    ? "Break"
    : `Block ${block.number}, ${IDENTITY_LABELS[block.identity].toLowerCase()}`;
}

function rounded(sets: number): string {
  return sets > 0 && sets < 1 ? "under 1" : String(Math.round(sets));
}

export function Atlas({ history, unit }: { history: History; unit: Unit }) {
  const [blockId, setBlockId] = useState<string | null>(null);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [liftKey, setLiftKey] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [mode, setMode] = useState<HeatMode>("load");
  const [chosenDay, setDay] = useState(history.lastDay);
  const [playing, setPlaying] = useState(false);
  const [tip, setTip] = useState<Tip | null>(null);
  const [plotRef, width] = useWidth<HTMLDivElement>(760);

  const block = history.blocks.find((item) => item.id === blockId) ?? null;
  const range = useMemo<Range>(
    () =>
      block
        ? { from: block.from, to: block.to }
        : { from: history.firstDay, to: history.lastDay },
    [block, history],
  );
  const day = Math.min(range.to, Math.max(range.from, chosenDay));
  const slice = useMemo(
    () => sliceHistory(history, { muscle, liftKey }),
    [history, muscle, liftKey],
  );
  const reading = useMemo(() => readAt(slice, day, range), [slice, day, range]);
  // Always the whole history, so a zoomed block still shows how it differed.
  const averages = useMemo(
    () => averageSets(slice, history.firstDay, history.lastDay),
    [slice, history],
  );

  const lifts = useMemo(
    () =>
      history.lifts.filter(
        (lift) =>
          (liftKey === null || lift.key === liftKey) &&
          matchesMuscle(lift.muscles, muscle) &&
          inRange(lift.sessions, range).length > 0,
      ),
    [history, liftKey, muscle, range],
  );
  const focus = lifts.find((lift) => lift.key === focusKey) ?? lifts[0] ?? null;
  const exercises = history.exercises.filter((item) =>
    matchesMuscle(item.muscles, muscle),
  );

  useEffect(() => {
    if (!playing) {
      return;
    }
    const perMs = (range.to - range.from) / (PLAY_SECONDS * 1000);
    let frame = 0;
    let last = performance.now();
    let position = day;
    const tick = (now: number) => {
      position += (now - last) * perMs;
      last = now;
      if (position >= range.to) {
        setDay(range.to);
        setPlaying(false);
        return;
      }
      setDay(Math.floor(position));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // The loop keeps its own position, so it must not restart on every day it sets.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, range]);

  const moveTo = useCallback((next: number) => {
    setPlaying(false);
    setDay(next);
  }, []);

  function play() {
    if (!playing && day >= range.to) {
      setDay(range.from);
    }
    setPlaying(!playing);
  }

  function chooseBlock(id: string | null) {
    const next = history.blocks.find((item) => item.id === id);
    setPlaying(false);
    setBlockId(id);
    if (next) {
      setDay(next.to);
    }
  }

  function chooseMuscle(next: Muscle | null) {
    setMuscle(next);
    const current = history.exercises.find((item) => item.key === liftKey);
    if (current && !matchesMuscle(current.muscles, next)) {
      setLiftKey(null);
    }
  }

  const today =
    history.blocks.find((item) => day >= item.from && day <= item.to) ?? null;
  const fills = Object.fromEntries(
    MUSCLES.map((item, index) => [
      item,
      heatFill(mode, reading.muscles[index]!, averages[index]!),
    ]),
  ) as Record<Muscle, string>;
  const filtered = block !== null || muscle !== null || liftKey !== null;

  return (
    <div className="atlas">
      <div className="filters">
        <Select
          label="Block"
          onChange={(value) => chooseBlock(value || null)}
          options={[
            ["", "All history"],
            ...history.blocks
              .filter((item) => item.kind === "block")
              .map((item): [string, string] => [
                item.id,
                `${blockName(item)} (${fullDate(item.from)})`,
              ]),
          ]}
          value={blockId ?? ""}
        />
        <Select
          label="Muscle"
          onChange={(value) => chooseMuscle((value || null) as Muscle | null)}
          options={[
            ["", "All muscles"],
            ...MUSCLES.map((item): [string, string] => [item, MUSCLE_LABELS[item]]),
          ]}
          value={muscle ?? ""}
        />
        <Select
          label="Exercise"
          onChange={(value) => setLiftKey(value || null)}
          options={[
            ["", "All exercises"],
            ...exercises.map((item): [string, string] => [item.key, item.name]),
          ]}
          value={liftKey ?? ""}
        />
        {filtered ? (
          <button
            className="text-button"
            onClick={() => {
              setBlockId(null);
              setMuscle(null);
              setLiftKey(null);
            }}
            type="button"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      <BlockStrip
        blocks={history.blocks}
        day={day}
        history={history}
        onChoose={chooseBlock}
        selected={blockId}
      />

      <div className="stage">
        <section aria-label="Body map" className="sea">
          <div className="sea-head">
            <h2>{fullDate(day)}</h2>
            <p>{today ? blockName(today) : ""}</p>
          </div>
          <BodyMap
            fills={fills}
            label={`Muscle map for the four weeks up to ${fullDate(day)}. The same numbers are in the table below the charts.`}
            onHover={(item, event) =>
              setTip(
                item && event
                  ? {
                      x: event.clientX,
                      y: event.clientY,
                      value: `${rounded(reading.muscles[muscleIndex(item)]!)} sets a week`,
                      label: `${MUSCLE_LABELS[item]}, usually ${rounded(averages[muscleIndex(item)]!)}`,
                    }
                  : null,
              )
            }
            onSelect={(item) => chooseMuscle(item === muscle ? null : item)}
            selected={muscle}
          />
          <fieldset className="switch">
            <legend className="sr-only">Color muscles by</legend>
            {(
              [
                ["load", "Sets a week"],
                ["change", "Against your average"],
              ] as const
            ).map(([value, label]) => (
              <label key={value}>
                <input
                  checked={mode === value}
                  name="heat-mode"
                  onChange={() => setMode(value)}
                  type="radio"
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <ul className="legend">
            {classesFor(mode).map((item) => (
              <li key={item.label}>
                <i style={{ background: item.fill }} />
                {item.label}
              </li>
            ))}
          </ul>
        </section>

        <div className="charts">
          <Readout
            day={day}
            history={history}
            lifts={lifts}
            range={range}
            reading={reading}
            slice={slice}
            unit={unit}
          />
          <Tracks
            averages={averages}
            day={day}
            focus={focus}
            history={history}
            lifts={lifts}
            mode={mode}
            muscle={muscle}
            onDay={moveTo}
            onFocus={setFocusKey}
            onMuscle={(item) => chooseMuscle(item === muscle ? null : item)}
            onTip={setTip}
            plotRef={plotRef}
            range={range}
            reading={reading}
            slice={slice}
            unit={unit}
            width={width}
          />
        </div>
      </div>

      <div className="dock">
        <button className="play" onClick={play} type="button">
          <svg aria-hidden="true" height="16" viewBox="0 0 16 16" width="16">
            {playing ? (
              <path d="M3 2h4v12H3zM9 2h4v12H9z" />
            ) : (
              <path d="M3 1.5v13l11-6.5z" />
            )}
          </svg>
          {playing ? "Pause" : "Play"}
        </button>
        <input
          aria-label="Date"
          aria-valuetext={`${fullDate(day)}, ${IDENTITY_LABELS[reading.identity]}`}
          max={range.to}
          min={range.from}
          onChange={(event) => moveTo(Number(event.target.value))}
          type="range"
          value={day}
        />
        <output>{fullDate(day)}</output>
      </div>

      <PlateauTable
        lifts={lifts}
        onShow={(lift, to) => {
          setFocusKey(lift);
          moveTo(to);
        }}
        range={range}
        unit={unit}
      />
      <BlockTable
        history={history}
        onDownload={() =>
          downloadCsv("training-atlas-weekly.csv", weeklyCsv(history, slice, range))
        }
        range={range}
        slice={slice}
      />

      {tip ? (
        <div
          className="tip"
          role="presentation"
          style={{
            left: tip.x,
            top: tip.y,
            transform: `translate(${tip.x > 220 ? "calc(-100% - 12px)" : "14px"}, -120%)`,
          }}
        >
          <strong>{tip.value}</strong>
          <span>{tip.label}</span>
        </div>
      ) : null}
    </div>
  );
}

type Reading = ReturnType<typeof readAt>;
type SliceData = ReturnType<typeof sliceHistory>;

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select onChange={(event) => onChange(event.target.value)} value={value}>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The whole history at a glance. Always complete, so it also shows where a zoom sits. */
function BlockStrip({
  blocks,
  history,
  selected,
  day,
  onChoose,
}: {
  blocks: Block[];
  history: History;
  selected: string | null;
  day: number;
  onChoose: (id: string | null) => void;
}) {
  const whole = { from: history.firstDay, to: history.lastDay };
  return (
    <div aria-label="Training blocks" className="strip" role="group">
      {blocks.map((block) => {
        const style = { flexGrow: block.to - block.from + 1 };
        if (block.kind === "break") {
          return (
            <span
              className="strip-break"
              key={block.id}
              style={style}
              title={`Break, ${plural(block.to - block.from + 1, "day")}`}
            />
          );
        }
        const band = BANDS.findIndex((item) => item === block.identity);
        return (
          <button
            aria-label={`${block.number} ${IDENTITY_LABELS[block.identity]}, training block from ${fullDate(block.from)} to ${fullDate(block.to)}`}
            aria-pressed={selected === block.id}
            key={block.id}
            onClick={() => onChoose(selected === block.id ? null : block.id)}
            style={
              { ...style, "--band": BAND_FILLS[band] ?? "#7b8a95" } as CSSProperties
            }
            title={`${blockName(block)}, ${fullDate(block.from)} to ${fullDate(block.to)}`}
            type="button"
          >
            <b>{block.number}</b> <span>{IDENTITY_LABELS[block.identity]}</span>
          </button>
        );
      })}
      <i className="strip-now" style={{ left: `${fraction(whole, day + 1) * 100}%` }} />
    </div>
  );
}

function Readout({
  reading,
  slice,
  day,
  range,
  history,
  lifts,
  unit,
}: {
  reading: Reading;
  slice: SliceData;
  day: number;
  range: Range;
  history: History;
  lifts: Lift[];
  unit: Unit;
}) {
  const total = reading.bands[0] + reading.bands[1] + reading.bands[2];
  const top = reading.bands.indexOf(Math.max(...reading.bands)) as 0 | 1 | 2;
  const busiest = MUSCLES.map((muscle, index) => ({
    muscle,
    sets: reading.muscles[index]!,
  }))
    .filter((item) => item.sets > 0)
    .sort((left, right) => right.sets - left.sets)
    .slice(0, 3);
  // Only muscles this athlete does train: a gap means nothing without a habit.
  const quiet = MUSCLES.flatMap((muscle, index) => {
    if (muscleSets(slice, index, history.firstDay, day) === 0) {
      return [];
    }
    const days = daysSince(slice, index, day, history.firstDay);
    return days !== null && days >= QUIET_DAYS ? [{ muscle, days }] : [];
  })
    .sort((left, right) => right.days - left.days)
    .slice(0, 3);
  const stuck = lifts
    .flatMap((lift) =>
      lift.plateaus
        .filter(
          (plateau) =>
            day - plateau.from >= PLATEAU_MIN_DAYS &&
            // The session that broke it is already a new high.
            (plateau.outcome === "broken" ? day < plateau.to : day <= plateau.to),
        )
        .map((plateau) => ({ lift, plateau })),
    )
    .slice(0, 3);

  return (
    <dl className="readout">
      <div>
        <dt>Training identity</dt>
        <dd className="readout-main">{IDENTITY_LABELS[reading.identity]}</dd>
        <dd>
          {total > 0
            ? `${Math.round((reading.bands[top] / total) * 100)}% of sets at ${BAND_LABELS[BANDS[top]].range}`
            : `Nothing logged in the ${day - range.from + 1 < WINDOW_DAYS ? "days so far" : "last four weeks"}`}
        </dd>
      </div>
      <div>
        <dt>Most worked</dt>
        {busiest.length > 0 ? (
          busiest.map((item) => (
            <dd key={item.muscle}>
              <b>{MUSCLE_LABELS[item.muscle]}</b> {rounded(item.sets)} sets a week
            </dd>
          ))
        ) : (
          <dd>None</dd>
        )}
      </div>
      <div>
        <dt>Gone quiet</dt>
        {quiet.length > 0 ? (
          quiet.map((item) => (
            <dd key={item.muscle}>
              <b>{MUSCLE_LABELS[item.muscle]}</b> {item.days} days ago
            </dd>
          ))
        ) : (
          <dd>Nothing left alone for three weeks</dd>
        )}
      </div>
      <div>
        <dt>Stuck lifts</dt>
        {stuck.length > 0 ? (
          stuck.map(({ lift, plateau }) => (
            <dd key={lift.key}>
              <b>{lift.name}</b> {weeksOf({ from: plateau.from, to: day })} weeks,{" "}
              {formatEstimate(plateau.levelKg, unit)}
            </dd>
          ))
        ) : (
          <dd>None on this date</dd>
        )}
      </div>
    </dl>
  );
}

function Tracks({
  history,
  slice,
  range,
  day,
  reading,
  averages,
  mode,
  muscle,
  lifts,
  focus,
  unit,
  width,
  plotRef,
  onDay,
  onFocus,
  onMuscle,
  onTip,
}: {
  history: History;
  slice: SliceData;
  range: Range;
  day: number;
  reading: Reading;
  averages: number[];
  mode: HeatMode;
  muscle: Muscle | null;
  lifts: Lift[];
  focus: Lift | null;
  unit: Unit;
  width: number;
  plotRef: React.RefObject<HTMLDivElement | null>;
  onDay: (day: number) => void;
  onFocus: (key: string) => void;
  onMuscle: (muscle: Muscle) => void;
  onTip: (tip: Tip | null) => void;
}) {
  const dragging = useRef(false);
  const ticks = useMemo(() => monthTicks(range, width), [range, width]);
  const total = reading.bands[0] + reading.bands[1] + reading.bands[2];
  const others = lifts.filter((lift) => lift !== focus).slice(0, LIFT_ROWS);
  const focusTrend = focus ? trendAt(focus.sessions, day) : null;
  const focusBefore = focus ? trendAt(focus.sessions, day - 84) : null;

  // These only change with the filters, so scrubbing never redraws them.
  const matrix = useMemo(
    () => (
      <MuscleMatrix
        averages={averages}
        mode={mode}
        range={range}
        slice={slice}
        width={width}
      />
    ),
    [averages, mode, range, slice, width],
  );
  const identity = useMemo(
    () => <IdentityChart range={range} slice={slice} width={width} />,
    [range, slice, width],
  );
  const chart = useMemo(
    () =>
      focus ? <LiftChart lift={focus} range={range} unit={unit} width={width} /> : null,
    [focus, range, unit, width],
  );

  function pointerDay(event: React.PointerEvent): number | null {
    const box = plotRef.current?.getBoundingClientRect();
    if (!box) {
      return null;
    }
    const share = (event.clientX - box.left) / box.width;
    return share < 0 && !dragging.current
      ? null
      : dayAt(range, Math.min(0.9999, Math.max(0, share)));
  }

  function describe(event: React.PointerEvent, at: number): Tip | null {
    const track = (event.target as Element).closest<HTMLElement>("[data-track]");
    const place = { x: event.clientX, y: event.clientY };
    const monday = at - ((at - history.start) % 7);
    if (track?.dataset.track === "muscles") {
      const row = Math.floor(
        (event.clientY - track.getBoundingClientRect().top) / ROW_HEIGHT,
      );
      const item = MUSCLES[row];
      return item
        ? {
            ...place,
            value: plural(muscleSets(slice, row, monday, monday + 6), "set"),
            label: `${MUSCLE_LABELS[item]}, week of ${fullDate(monday)}`,
          }
        : null;
    }
    if (track?.dataset.track === "identity") {
      const bands = bandsBetween(slice, Math.max(range.from, at - WINDOW_DAYS + 1), at);
      const sum = bands[0] + bands[1] + bands[2];
      return sum > 0
        ? {
            ...place,
            value: BANDS.map(
              (band, index) =>
                `${BAND_LABELS[band].name} ${Math.round((bands[index]! / sum) * 100)}%`,
            ).join(", "),
            label: `Four weeks up to ${fullDate(at)}`,
          }
        : null;
    }
    if (track?.dataset.track === "lift") {
      const lift = lifts.find((item) => item.key === track.dataset.lift);
      if (!lift) {
        return null;
      }
      // Nearest session, so nobody has to hit a two-pixel dot.
      const index = lastIndexAt(lift.sessions, at);
      const session = [lift.sessions[index], lift.sessions[index + 1]]
        .filter((item) => item !== undefined)
        .filter((item) => item.day >= range.from && item.day <= range.to)
        .sort((left, right) => Math.abs(left.day - at) - Math.abs(right.day - at))[0];
      return session
        ? {
            ...place,
            value: `${formatEstimate(session.e1rmKg, unit)} estimated max`,
            label: `${lift.name}, ${formatWeight(session.weightKg, unit)} for ${plural(session.reps, "rep")}, ${fullDate(session.day)}`,
          }
        : null;
    }
    return null;
  }

  return (
    <div
      className="tracks"
      onPointerCancel={() => {
        dragging.current = false;
      }}
      onPointerDown={(event) => {
        if (event.button !== 0 || (event.target as Element).closest("button")) {
          return;
        }
        const next = pointerDay(event);
        if (next !== null) {
          dragging.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          onTip(null);
          onDay(next);
        }
      }}
      onPointerLeave={() => onTip(null)}
      onPointerMove={(event) => {
        const next = pointerDay(event);
        if (dragging.current) {
          if (next !== null) {
            onDay(next);
          }
        } else if (event.pointerType === "mouse") {
          onTip(next === null ? null : describe(event, next));
        }
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
    >
      <div className="track track--axis">
        <span />
        <div className="plot" ref={plotRef}>
          {ticks.map((tick) => (
            <span
              className={tick.year ? "axis-tick axis-tick--year" : "axis-tick"}
              key={tick.day}
              style={{ left: `${fraction(range, tick.day) * 100}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
      </div>

      <div className="track">
        <div className="gutter gutter--rows">
          {MUSCLES.map((item, index) => (
            <button
              aria-pressed={muscle === item}
              key={item}
              onClick={() => onMuscle(item)}
              style={{ height: ROW_HEIGHT }}
              type="button"
            >
              <span>{MUSCLE_LABELS[item]}</span>
              <b>{rounded(reading.muscles[index]!)}</b>
            </button>
          ))}
        </div>
        <div className="plot" data-track="muscles">
          {matrix}
        </div>
      </div>

      <div className="track">
        <div className="gutter gutter--bands">
          {[...BANDS].reverse().map((band) => {
            const index = BANDS.indexOf(band);
            return (
              <p key={band}>
                <i style={{ background: BAND_FILLS[index] }} />
                <span>{BAND_LABELS[band].range.replace(" to ", "\u2013")}</span>
                <b>
                  {total > 0
                    ? `${Math.round((reading.bands[index]! / total) * 100)}%`
                    : "0%"}
                </b>
              </p>
            );
          })}
        </div>
        <div className="plot" data-track="identity">
          {identity}
        </div>
      </div>

      {focus ? (
        <div className="track track--lift">
          <div className="gutter gutter--lift">
            <h3>{focus.name}</h3>
            <p className="lift-value">
              {focusTrend === null ? "Not trained" : formatEstimate(focusTrend, unit)}
            </p>
            <p>
              {focusTrend === null
                ? "in these four weeks"
                : focusBefore === null
                  ? "estimated max"
                  : `estimated max, ${changeText(focusTrend - focusBefore, unit)} in 12 weeks`}
            </p>
          </div>
          <div className="plot" data-lift={focus.key} data-track="lift">
            {chart}
          </div>
        </div>
      ) : (
        <p className="track-empty">
          No estimated max here. It needs a weighted exercise with sets of 1 to 12 reps.
        </p>
      )}

      {others.map((lift) => {
        const value = trendAt(lift.sessions, day);
        return (
          <div className="track" key={lift.key}>
            <div className="gutter gutter--row">
              <button
                onClick={() => onFocus(lift.key)}
                title={`Enlarge ${lift.name}`}
                type="button"
              >
                <span>{lift.name}</span>
                <b>{value === null ? "" : formatEstimate(value, unit)}</b>
              </button>
            </div>
            <div className="plot" data-lift={lift.key} data-track="lift">
              <SparkMemo lift={lift} range={range} width={width} />
            </div>
          </div>
        );
      })}

      <div aria-hidden="true" className="overlay">
        {blockLines(history, range).map((at) => (
          <i
            className="block-line"
            key={at}
            style={{ left: `${fraction(range, at) * 100}%` }}
          />
        ))}
        <i
          className="window-zone"
          style={{
            left: `${fraction(range, reading.from) * 100}%`,
            width: `${(fraction(range, day + 1) - fraction(range, reading.from)) * 100}%`,
          }}
        />
        <i
          className="playhead"
          style={{ left: `${fraction(range, day + 1) * 100}%` }}
        />
      </div>
    </div>
  );
}

function blockLines(history: History, range: Range): number[] {
  return history.blocks
    .map((block) => block.from)
    .filter((from) => from > range.from && from <= range.to);
}

function SparkMemo({
  lift,
  range,
  width,
}: {
  lift: Lift;
  range: Range;
  width: number;
}) {
  return useMemo(
    () => <LiftSpark lift={lift} range={range} width={width} />,
    [lift, range, width],
  );
}

function changeText(kg: number, unit: Unit): string {
  const amount = formatEstimate(Math.abs(kg), unit);
  return amount.startsWith("0 ") ? "no change" : `${kg > 0 ? "up" : "down"} ${amount}`;
}

function PlateauTable({
  lifts,
  range,
  unit,
  onShow,
}: {
  lifts: Lift[];
  range: Range;
  unit: Unit;
  onShow: (liftKey: string, day: number) => void;
}) {
  const [all, setAll] = useState(false);
  const plateaus = lifts
    .flatMap((lift) => lift.plateaus)
    .filter((plateau) => plateau.from >= range.from && plateau.to <= range.to)
    .sort((left, right) => right.to - left.to);
  const shown = all ? plateaus : plateaus.slice(0, 8);
  return (
    <section className="section">
      <h2>Every plateau, and what the training looked like</h2>
      <p>
        A plateau is eight weeks or more, with at least eight sessions, without beating
        a lift&apos;s estimated max. The last column is the six weeks before it broke.
        Compare it with the plateau to see what changed. It can&apos;t show the cause.
      </p>
      {plateaus.length === 0 ? (
        <p className="track-empty">No plateaus in this view.</p>
      ) : (
        <div aria-label="Plateaus" className="table-scroll" role="region" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Lift</th>
                <th>Dates</th>
                <th>Weeks</th>
                <th>Estimated max</th>
                <th>Ended</th>
                <th>During it</th>
                <th>Before it broke</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((plateau) => (
                <tr key={`${plateau.liftKey}-${plateau.from}`}>
                  <th scope="row">
                    <button
                      className="text-button"
                      onClick={() => {
                        onShow(plateau.liftKey, plateau.to);
                        document
                          .querySelector(".stage")
                          ?.scrollIntoView({ block: "start" });
                      }}
                      type="button"
                    >
                      {plateau.liftName}
                    </button>
                  </th>
                  <td>
                    {fullDate(plateau.from)} to {fullDate(plateau.to)}
                  </td>
                  <td>{weeksOf(plateau)}</td>
                  <td>{describePlateau(plateau, unit)}</td>
                  <td>
                    {
                      {
                        broken: "New high",
                        ended: "Lift paused",
                        open: "Still going",
                      }[plateau.outcome]
                    }
                  </td>
                  <td>{phaseText(plateau.during)}</td>
                  <td>{plateau.runUp ? phaseText(plateau.runUp) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {plateaus.length > 8 ? (
        <button className="text-button" onClick={() => setAll(!all)} type="button">
          {all ? "Show the latest 8" : `Show all ${plateaus.length}`}
        </button>
      ) : null}
    </section>
  );
}

function phaseText(phase: { setsPerWeek: number; avgReps: number }): string {
  return `${phase.setsPerWeek.toFixed(1)} sets a week, ${phase.avgReps.toFixed(1)} reps`;
}

function BlockTable({
  history,
  slice,
  range,
  onDownload,
}: {
  history: History;
  slice: SliceData;
  range: Range;
  onDownload: () => void;
}) {
  const blocks = history.blocks.filter(
    (block) =>
      block.kind === "block" && block.from >= range.from && block.to <= range.to,
  );
  return (
    <section className="section">
      <h2>Weekly sets per muscle, block by block</h2>
      <p>
        Blocks are found in the log itself: a new one starts after two weeks off, or
        where the rep ranges or the amount of work changed and stayed changed.
      </p>
      <div
        aria-label="Weekly sets per muscle"
        className="table-scroll"
        role="region"
        tabIndex={0}
      >
        <table className="numbers">
          <thead>
            <tr>
              <th>Muscle</th>
              {blocks.map((block) => (
                <th key={block.id}>
                  Block {block.number}
                  <small>{IDENTITY_LABELS[block.identity]}</small>
                  <small>from {fullDate(block.from)}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MUSCLES.map((item, index) => (
              <tr key={item}>
                <th scope="row">{MUSCLE_LABELS[item]}</th>
                {blocks.map((block) => {
                  const sets =
                    muscleSets(slice, index, block.from, block.to) /
                    Math.max(1, (block.to - block.from + 1) / 7);
                  return (
                    <td key={block.id}>
                      <i style={{ background: heatFill("load", sets, 0) }} />
                      {sets.toFixed(1)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="button button--quiet" onClick={onDownload} type="button">
        Download weekly numbers (CSV)
      </button>
    </section>
  );
}
