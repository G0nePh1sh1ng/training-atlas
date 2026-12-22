"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HistorySource } from "@/lib/hevy/source";
import {
  availableDesigns,
  CARD_SIZES,
  CARD_STATS,
  drawCard,
  type CardDesign,
  type CardSize,
  type CardStat,
} from "@/lib/rewind/cards";
import { displayFont } from "./disc";
import { HistoryGate, type RewindContext } from "./history-gate";

const DESIGN_LABELS: Record<CardDesign, string> = {
  plate: "Your plate",
  record: "Record of the year",
  numbers: "By the numbers",
};

export function CardStudio({ source }: { source: HistorySource }) {
  return (
    <HistoryGate path="/cards" source={source}>
      {(context) => <Studio context={context} />}
    </HistoryGate>
  );
}

function Studio({ context }: { context: RewindContext }) {
  const { review, unit, sample, controls, href } = context;
  const designs = availableDesigns(review);
  const [chosen, setDesign] = useState<CardDesign>("plate");
  const design = designs.includes(chosen) ? chosen : "plate";
  const [size, setSize] = useState<CardSize>("story");
  const [name, setName] = useState("");
  const [stats, setStats] = useState<CardStat[]>(["workouts", "records", "volume"]);
  const [message, setMessage] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height } = CARD_SIZES[size];

  useEffect(() => {
    let current = true;
    const family = displayFont();
    const draw = () => {
      const context2d = canvas.current?.getContext("2d");
      if (current && context2d) {
        drawCard(context2d, review, {
          design,
          size,
          name,
          stats,
          unit,
          sample,
          fontFamily: family,
        });
      }
    };
    draw();
    // Canvas text falls back silently, so draw again once the typeface is in.
    Promise.all(
      ["500", "600", "800 expanded"].map((style) =>
        document.fonts.load(`${style} 40px ${family}`),
      ),
    ).then(draw, () => undefined);
    return () => {
      current = false;
    };
  }, [review, design, size, name, stats, unit, sample]);

  const exportFile = async () => {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.current ? canvas.current.toBlob(resolve, "image/png") : resolve(null),
    );
    if (!blob) {
      throw new Error("Canvas export failed.");
    }
    return new File([blob], `rewind-${review.year}-${design}-${size}.png`, {
      type: "image/png",
    });
  };

  const save = async () => {
    try {
      download(await exportFile());
      setMessage("Image saved to your downloads.");
    } catch {
      setMessage("The image could not be created. Try again.");
    }
  };

  const share = async () => {
    try {
      const file = await exportFile();
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        setMessage("");
      } else {
        download(file);
        setMessage(
          "This browser cannot share images, so we saved it to your downloads.",
        );
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage("Sharing did not work. Try saving the image instead.");
      }
    }
  };

  return (
    <main className="page">
      <div className="page-head">
        <h1>Make a card</h1>
        {controls}
      </div>
      <div className="studio">
        <div className="studio-preview">
          <canvas
            aria-label={`Preview of your ${DESIGN_LABELS[design]} card for ${review.year}`}
            height={height}
            ref={canvas}
            role="img"
            width={width}
          />
        </div>

        <div className="studio-options">
          <Options
            legend="Design"
            onChange={setDesign}
            options={designs.map((id) => ({ id, label: DESIGN_LABELS[id] }))}
            value={design}
          />
          <Options
            legend="Size"
            onChange={setSize}
            options={(Object.keys(CARD_SIZES) as CardSize[]).map((id) => ({
              id,
              label: CARD_SIZES[id].label,
            }))}
            value={size}
          />
          {design === "record" ? null : (
            <fieldset className="options">
              <legend>What to show</legend>
              <div>
                {CARD_STATS.map(({ id, label }) => {
                  const checked = stats.includes(id);
                  return (
                    <label className="chip" key={id}>
                      <input
                        checked={checked}
                        disabled={!checked && stats.length >= 4}
                        onChange={() =>
                          setStats((current) =>
                            checked
                              ? current.filter((stat) => stat !== id)
                              : [...current, id],
                          )
                        }
                        type="checkbox"
                      />
                      <span>{label}</span>
                    </label>
                  );
                })}
              </div>
              <p className="fine">Pick up to four.</p>
            </fieldset>
          )}
          <label className="text-field">
            <span>Name on the card (optional)</span>
            <input
              autoComplete="off"
              maxLength={18}
              onChange={(event) => setName(event.target.value)}
              type="text"
              value={name}
            />
          </label>
          <div className="actions">
            <button className="button" onClick={() => void share()} type="button">
              Share image
            </button>
            <button
              className="button button--quiet"
              onClick={() => void save()}
              type="button"
            >
              Save image
            </button>
          </div>
          <p aria-live="polite" className="fine">
            {message || "Made in your browser. Nothing is uploaded or posted for you."}
          </p>
          <Link className="text-link" href={href("/rewind")}>
            Watch the story again
          </Link>
        </div>
      </div>
    </main>
  );
}

function Options<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="options">
      <legend>{legend}</legend>
      <div>
        {options.map((option) => (
          <label className="chip" key={option.id}>
            <input
              checked={value === option.id}
              name={legend}
              onChange={() => onChange(option.id)}
              type="radio"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
