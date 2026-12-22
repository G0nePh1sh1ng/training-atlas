"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import type { HistorySource } from "@/lib/hevy/source";
import { availableYears, buildYearReview } from "@/lib/rewind/analyze";
import {
  createDemoHistory,
  SAMPLE_LABELS,
  SAMPLES,
  type Sample,
} from "@/lib/rewind/demo";
import type { Unit } from "@/lib/rewind/format";
import type { TrainingWorkout, YearReview } from "@/lib/rewind/types";
import { loadLiveHistory, setUnit, setYear, useRewindStore } from "./store";

export interface RewindContext {
  review: YearReview;
  unit: Unit;
  sample: boolean;
  /** Keeps the chosen sample athlete while moving between pages. */
  href: (path: string) => string;
  controls: React.ReactNode;
}

/** Turns a history source into a year, or into the right thing to say instead. */
export function HistoryGate({
  source,
  path,
  children,
}: {
  source: HistorySource;
  path: string;
  children: (context: RewindContext) => React.ReactNode;
}) {
  const store = useRewindStore();
  const { live, unit } = store;
  const sample = source.kind === "demo" ? source.sample : null;
  const forced = source.kind === "demo" && source.forced;

  useEffect(() => {
    if (source.kind === "live") {
      void loadLiveHistory();
    }
  }, [source.kind]);

  const history = useMemo<TrainingWorkout[] | null>(() => {
    if (sample) {
      return createDemoHistory(sample);
    }
    return live.status === "ready" ? live.workouts : null;
  }, [sample, live]);
  const years = useMemo(() => availableYears(history ?? []), [history]);
  const year = store.year && years.includes(store.year) ? store.year : years[0];
  const review = useMemo(
    () => (history && year ? buildYearReview(history, year) : null),
    [history, year],
  );

  const href = (target: string) =>
    sample && (forced || sample !== "year") ? `${target}?demo=${sample}` : target;
  const switcher = sample ? <SampleSwitcher current={sample} path={path} /> : null;

  if (source.kind === "error") {
    return (
      <Message title="Your connection needs a refresh.">
        <p>{source.message}</p>
        <div className="actions">
          <Link className="button" href="/connect">
            Reconnect Hevy
          </Link>
          <Link className="button button--quiet" href={`${path}?demo=year`}>
            See a sample year
          </Link>
        </div>
      </Message>
    );
  }
  if (source.kind === "disconnected") {
    return (
      <Message title="Connect Hevy to see your year.">
        <p>
          Rewind reads your workouts and nothing else. It never changes your log. Want
          to look around first? Try a sample athlete.
        </p>
        <div className="actions">
          <Link className="button" href="/connect">
            Connect Hevy
          </Link>
          <Link className="button button--quiet" href={`${path}?demo=year`}>
            See a sample year
          </Link>
        </div>
      </Message>
    );
  }
  if (source.kind === "live" && live.status === "loading") {
    return (
      <Message title="Rewinding your training log.">
        <p aria-live="polite">
          {live.pageCount
            ? `Page ${live.page} of ${live.pageCount} loaded.`
            : "Asking Hevy for your workouts."}
        </p>
        <progress
          aria-label="Loading your workouts"
          max={live.pageCount ?? undefined}
          value={live.pageCount ? live.page : undefined}
        />
      </Message>
    );
  }
  if (source.kind === "live" && live.status === "error") {
    return (
      <Message title="Your history did not load.">
        <p role="alert">{live.message}</p>
        <div className="actions">
          {live.reconnect ? (
            <Link className="button" href="/connect">
              Reconnect Hevy
            </Link>
          ) : (
            <button
              className="button"
              onClick={() => void loadLiveHistory({ retry: true })}
              type="button"
            >
              Try again
            </button>
          )}
        </div>
      </Message>
    );
  }
  if (!review) {
    return (
      <>
        {switcher}
        <Message title="Your first groove is still to come.">
          <p>
            There are no workouts to rewind yet. Log one in Hevy, then come back: a
            single session starts your plate, and records appear from the second time
            you do a lift.
          </p>
          <div className="actions">
            <Link className="button" href={`${path}?demo=year`}>
              See a sample year
            </Link>
          </div>
        </Message>
      </>
    );
  }

  const controls = (
    <div className="controls">
      {years.length > 1 ? (
        <label className="field">
          <span>Year</span>
          <select
            onChange={(event) => setYear(Number(event.target.value))}
            value={review.year}
          >
            {years.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      ) : null}
      <fieldset className="toggle">
        <legend className="sr-only">Weight unit</legend>
        {(["kg", "lb"] as const).map((option) => (
          <label key={option}>
            <input
              checked={unit === option}
              name="unit"
              onChange={() => setUnit(option)}
              type="radio"
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );

  return (
    <>
      {switcher}
      {children({ review, unit, sample: sample !== null, href, controls })}
    </>
  );
}

function SampleSwitcher({ current, path }: { current: Sample; path: string }) {
  return (
    <nav aria-label="Sample athlete" className="samples">
      <span>You are looking at a fictional athlete.</span>
      <span className="samples-options">
        {SAMPLES.map((sample) => (
          <Link
            aria-current={sample === current ? "true" : undefined}
            href={`${path}?demo=${sample}`}
            key={sample}
          >
            {SAMPLE_LABELS[sample]}
          </Link>
        ))}
      </span>
    </nav>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="message">
      <h1>{title}</h1>
      {children}
    </section>
  );
}
