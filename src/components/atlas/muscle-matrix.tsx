"use client";

import { useEffect, useMemo, useRef } from "react";
import { muscleSets, type Slice } from "@/lib/atlas/atlas";
import { MUSCLE_COUNT } from "@/lib/atlas/muscles";
import { heatFill, type HeatMode } from "./palette";
import { fraction, type Range } from "./scale";

export const ROW_HEIGHT = 18;
export const MATRIX_HEIGHT = MUSCLE_COUNT * ROW_HEIGHT;

/** One cell per muscle per week. A canvas, so ten years scrub as fast as one. */
export function MuscleMatrix({
  slice,
  range,
  averages,
  mode,
  width,
}: {
  slice: Slice;
  range: Range;
  averages: number[];
  mode: HeatMode;
  width: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cells = useMemo(() => {
    const result: Array<{ from: number; to: number; sets: number[] }> = [];
    const firstWeek = Math.floor((range.from - slice.start) / 7);
    for (let week = firstWeek; slice.start + week * 7 <= range.to; week += 1) {
      const from = slice.start + week * 7;
      result.push({
        from: Math.max(from, range.from),
        to: Math.min(from + 6, range.to),
        sets: averages.map((_, muscle) => muscleSets(slice, muscle, from, from + 6)),
      });
    }
    return result;
  }, [slice, range, averages]);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(MATRIX_HEIGHT * ratio);
    context.scale(ratio, ratio);
    context.clearRect(0, 0, width, MATRIX_HEIGHT);
    for (const cell of cells) {
      const left = fraction(range, cell.from) * width;
      const right = fraction(range, cell.to + 1) * width;
      const gap = right - left > 5 ? 1 : 0;
      cell.sets.forEach((sets, muscle) => {
        context.fillStyle = heatFill(mode, sets, averages[muscle]!);
        context.fillRect(
          left,
          muscle * ROW_HEIGHT + 1,
          Math.max(0.5, right - left - gap),
          ROW_HEIGHT - 2,
        );
      });
    }
  }, [cells, range, averages, mode, width]);

  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      style={{ display: "block", width: "100%", height: MATRIX_HEIGHT }}
    />
  );
}
