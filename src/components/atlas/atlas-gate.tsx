"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { buildHistory } from "@/lib/atlas/atlas";
import {
  createDemoHistory,
  SAMPLE_LABELS,
  SAMPLES,
  type Sample,
} from "@/lib/atlas/demo";
import type { TrainingWorkout } from "@/lib/atlas/types";
import type { HistorySource } from "@/lib/hevy/source";
import { Atlas } from "./atlas";
import { loadLiveHistory, setUnit, useAtlasStore } from "./store";

/** Turns a history source into an atlas, or into the right thing to say instead. */
export function AtlasGate({ source }: { source: HistorySource }) {
  const { live, unit } = useAtlasStore();
  const sample = source.kind === "sample" ? source.sample : null;

  useEffect(() => {
    if (source.kind === "live") {
      void loadLiveHistory();
    }
  }, [source.kind]);

  const workouts = useMemo<TrainingWorkout[] | null>(() => {
    if (sample) {
      return createDemoHistory(sample);
    }
    return live.status === "ready" ? live.workouts : null;
  }, [sample, live]);
  const history = useMemo(() => (workouts ? buildHistory(workouts) : null), [workouts]);

  if (source.kind === "expired") {
    return (
      <Message title="Your Hevy connection has expired.">
        <p>Connect again to see your training, or look around with a sample athlete.</p>
        <div className="actions">
          <Link className="button" href="/connect">
            Connect again
          </Link>
          <Link className="button button--quiet" href="/?demo=full">
            See the sample
          </Link>
        </div>
      </Message>
    );
  }
  if (source.kind === "live" && live.status === "loading") {
    return (
      <Message title="Mapping your training.">
        <p aria-live="polite">
          {live.pageCount
            ? `${live.page} of ${live.pageCount} pages of workouts loaded.`
            : "Asking Hevy for your workouts."}
        </p>
        <progress
          aria-label="Loading your workouts"
          max={live.pageCount || undefined}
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
              Connect again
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

  return (
    <main className="page">
      <div className="intro">
        <div>
          <h1>Drag through your training and watch it move.</h1>
          <p>
            The body shows the four weeks up to the line. The charts share one timeline,
            so you can see what you were training when a lift moved or got stuck.
          </p>
        </div>
        <div className="intro-side">
          {source.kind === "sample" ? (
            <SampleBar canConnect={source.canConnect} current={source.sample} />
          ) : null}
          <fieldset className="switch">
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
      </div>
      {history ? (
        <Atlas history={history} key={sample ?? "live"} unit={unit} />
      ) : (
        <section className="message message--inline">
          <h2>Nothing to map yet.</h2>
          <p>
            Log a workout in Hevy, then come back. One session colors the body, a month
            fills the timeline, and plateaus need at least eight weeks.
          </p>
          <Link className="button" href="/?demo=full">
            See the sample athlete
          </Link>
        </section>
      )}
    </main>
  );
}

function SampleBar({ current, canConnect }: { current: Sample; canConnect: boolean }) {
  return (
    <nav aria-label="Sample athlete" className="samples">
      <span>Fictional athlete:</span>
      {SAMPLES.map((sample) => (
        <Link
          aria-current={sample === current ? "true" : undefined}
          href={`/?demo=${sample}`}
          key={sample}
        >
          {SAMPLE_LABELS[sample]}
        </Link>
      ))}
      {canConnect ? (
        <Link className="samples-connect" href="/connect">
          Map your own training
        </Link>
      ) : null}
    </nav>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="message">
      <h1>{title}</h1>
      {children}
    </main>
  );
}
