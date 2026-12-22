"use client";

import { useEffect, useRef } from "react";
import { angleDelta, drawDisc } from "@/lib/rewind/disc";
import type { YearReview } from "@/lib/rewind/types";
import { useWidth } from "./hooks";

export function displayFont(): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") ||
    "sans-serif"
  );
}

export function Disc({
  review,
  upTo,
  rotation = 0,
  label,
  children,
  onTurn,
  onTurnEnd,
}: {
  review: YearReview;
  upTo: number;
  rotation?: number;
  label: string;
  children?: React.ReactNode;
  /** Receives the signed turn in radians while the plate is dragged. */
  onTurn?: (delta: number) => void;
  onTurnEnd?: () => void;
}) {
  const [frame, size] = useWidth<HTMLDivElement>(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lastAngle = useRef<number | null>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || size === 0) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = Math.round(size * ratio);
    if (element.width !== pixels) {
      element.width = pixels;
      element.height = pixels;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, size, size);
    drawDisc(context, review, {
      cx: size / 2,
      cy: size / 2,
      radius: size / 2 - 1,
      upTo,
      rotation,
      fontFamily: displayFont(),
    });
  }, [review, upTo, rotation, size]);

  const angleAt = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.atan2(
      event.clientY - box.top - box.height / 2,
      event.clientX - box.left - box.width / 2,
    );
  };
  const release = () => {
    if (lastAngle.current !== null) {
      lastAngle.current = null;
      onTurnEnd?.();
    }
  };

  return (
    <div className="disc" ref={frame}>
      <canvas
        aria-label={label}
        className={onTurn ? "disc-canvas disc-canvas--turns" : "disc-canvas"}
        ref={canvas}
        role="img"
        {...(onTurn
          ? {
              onPointerDown: (event: React.PointerEvent) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                lastAngle.current = angleAt(event);
              },
              onPointerMove: (event: React.PointerEvent) => {
                if (lastAngle.current === null) {
                  return;
                }
                const angle = angleAt(event);
                onTurn(angleDelta(lastAngle.current, angle));
                lastAngle.current = angle;
              },
              onPointerUp: release,
              onPointerCancel: release,
            }
          : {})}
      />
      {children ? <div className="disc-hub">{children}</div> : null}
    </div>
  );
}
