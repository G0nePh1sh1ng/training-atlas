"use client";

import { useEffect, useMemo, useState } from "react";
import { buildYearReview } from "@/lib/rewind/analyze";
import { createDemoHistory } from "@/lib/rewind/demo";
import { Disc } from "./disc";
import { useReducedMotion } from "./hooks";

/** The sample year as a plate you can spin. It coasts to a stop when let go. */
export function HeroPlate() {
  const review = useMemo(() => buildYearReview(createDemoHistory("year"), 2026)!, []);
  const reduced = useReducedMotion();
  const [rotation, setRotation] = useState(-Math.PI * 3);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (reduced || held) {
      return;
    }
    let frame = 0;
    const tick = () => {
      setRotation((value) => (Math.abs(value) < 0.0005 ? 0 : value * 0.965));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stop = setTimeout(() => cancelAnimationFrame(frame), 6000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(stop);
    };
  }, [reduced, held]);

  return (
    <Disc
      label="A sample training year drawn as a weight plate, one spoke per day"
      onTurn={(delta) => {
        setHeld(true);
        setRotation((value) => value + delta);
      }}
      onTurnEnd={() => setHeld(false)}
      review={review}
      rotation={reduced && !held ? 0 : rotation}
      upTo={review.lastIndex}
    >
      <span className="hub-value">2026</span>
      <span className="hub-label">sample athlete</span>
    </Disc>
  );
}
