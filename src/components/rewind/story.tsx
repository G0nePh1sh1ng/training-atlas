"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { HistorySource } from "@/lib/hevy/source";
import { SCENE_SECONDS, scenesFor } from "@/lib/rewind/story";
import { HistoryGate, type RewindContext } from "./history-gate";
import { useReducedMotion } from "./hooks";
import { SCENE_TONES, Scene } from "./scenes";

export function Story({ source }: { source: HistorySource }) {
  return (
    <HistoryGate path="/rewind" source={source}>
      {(context) => (
        <Player
          context={context}
          key={`${context.review.year}-${context.review.workouts[0]?.id}`}
        />
      )}
    </HistoryGate>
  );
}

function Player({ context }: { context: RewindContext }) {
  const scenes = useMemo(() => scenesFor(context.review), [context.review]);
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [run, setRun] = useState(0);
  const scene = scenes[index]!;
  const isLast = index === scenes.length - 1;
  const running = !paused && !held && !reduced;

  const go = (next: number) => {
    setIndex(Math.min(scenes.length - 1, Math.max(0, next)));
    // Stepping back onto the first scene should still replay it.
    setRun((value) => value + 1);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("select, input")) {
        return;
      }
      if (event.key === "ArrowRight") {
        go(index + 1);
      } else if (event.key === "ArrowLeft") {
        go(index - 1);
      } else if (
        event.key === " " &&
        !(event.target instanceof Element && event.target.closest("a, button"))
      ) {
        event.preventDefault();
        setPaused((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <main className={`player player--${SCENE_TONES[scene]}`}>
      <div className="player-bar">
        <div className="segments">
          {scenes.map((id, position) => (
            <button
              aria-current={position === index ? "step" : undefined}
              aria-label={`Go to scene ${position + 1} of ${scenes.length}`}
              className="segment"
              key={id}
              onClick={() => go(position)}
              type="button"
            >
              <span
                className={
                  position < index
                    ? "segment-fill segment-fill--done"
                    : position === index
                      ? "segment-fill segment-fill--now"
                      : "segment-fill"
                }
                key={position === index ? `now-${run}` : "rest"}
                onAnimationEnd={() => {
                  if (position === index && !isLast) {
                    go(index + 1);
                  }
                }}
                style={
                  position === index
                    ? {
                        animationDuration: `${SCENE_SECONDS[id]}s`,
                        animationPlayState: running ? "running" : "paused",
                      }
                    : undefined
                }
              />
            </button>
          ))}
        </div>
        <div className="player-actions">
          <Link className="player-brand" href="/">
            Rewind
          </Link>
          {context.sample ? <span className="player-sample">Sample data</span> : null}
          {reduced ? null : (
            <button
              className="player-button"
              onClick={() => setPaused((value) => !value)}
              type="button"
            >
              {paused ? "Play" : "Pause"}
            </button>
          )}
          <Link className="player-button" href={context.href("/timeline")}>
            Skip to timeline
          </Link>
        </div>
      </div>

      <div
        aria-live="polite"
        className="player-stage"
        onPointerCancel={() => setHeld(false)}
        onPointerDown={(event) => {
          if (!(event.target as Element).closest("a, button, select, label")) {
            setHeld(true);
          }
        }}
        onPointerLeave={() => setHeld(false)}
        onPointerUp={() => setHeld(false)}
      >
        <Scene
          context={context}
          key={`${scene}-${run}`}
          onReplay={() => go(0)}
          scene={scene}
        />
      </div>

      <div className="player-nav">
        <button
          className="player-button"
          disabled={index === 0}
          onClick={() => go(index - 1)}
          type="button"
        >
          Back
        </button>
        <span className="player-count">
          {index + 1} / {scenes.length}
        </span>
        <button
          className="player-button player-button--strong"
          disabled={isLast}
          onClick={() => go(index + 1)}
          type="button"
        >
          Next
        </button>
      </div>
    </main>
  );
}
