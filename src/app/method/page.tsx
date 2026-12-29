import type { Metadata } from "next";
import { PageFrame } from "@/components/site-layout";
import { SECONDARY_SHARE, WINDOW_DAYS } from "@/lib/atlas/atlas";
import { BREAK_DAYS } from "@/lib/atlas/blocks";
import {
  LIFT_GAP_DAYS,
  MAX_ESTIMATE_REPS,
  PLATEAU_MARGIN,
  PLATEAU_MIN_DAYS,
  PLATEAU_MIN_SESSIONS,
  TREND_DAYS,
} from "@/lib/atlas/lifts";

export const metadata: Metadata = { title: "How it works" };

export default function MethodPage() {
  return (
    <PageFrame>
      <main className="page page--text">
        <h1>How the numbers are made</h1>
        <p>
          These rules are the same for everyone. The atlas describes training you
          already did and predicts nothing.
        </p>

        <h2>Muscle sets</h2>
        <p>
          Warmups never count. Every other set counts as 1 for the exercise&apos;s main
          muscle and {SECONDARY_SHARE} for each assisting muscle, using Hevy&apos;s own
          exercise list. The body shows weekly sets averaged over the {WINDOW_DAYS / 7}{" "}
          weeks up to the date you pick. The grid shows each week by itself. Neck,
          cardio and full-body exercises have no place on the body, so they only count
          in the rep ranges.
        </p>

        <h2>Training identity</h2>
        <p>
          The share of sets at 1 to 5 reps (strength), 6 to 12 (hypertrophy) and 13 or
          more (endurance), over the same {WINDOW_DAYS / 7} weeks. A range needs half of
          the sets to name the identity. Otherwise it is mixed. The names are gym
          shorthand: muscle also grows outside 6 to 12 reps.
        </p>

        <h2>Estimated max</h2>
        <p>
          The Epley formula: weight × (1 + reps ÷ 30), from sets of 1 to{" "}
          {MAX_ESTIMATE_REPS} reps, because longer sets make poor estimates. Dots are
          the best set of a session. The line is the best of the last {TREND_DAYS} days.
          Bodyweight and assisted exercises are left out, because the log does not say
          how much you weighed.
        </p>

        <h2>Plateaus</h2>
        <p>
          At least {PLATEAU_MIN_DAYS / 7} weeks and {PLATEAU_MIN_SESSIONS} sessions
          without beating a lift&apos;s high by {PLATEAU_MARGIN * 100}%. Leave a lift
          alone for more than {LIFT_GAP_DAYS} days and the count starts again, so a
          comeback is not called a plateau. Slipping means the estimates also fell by
          more than 1% a month. A plateau may be intended: a phase of light, high-rep
          work rarely sets new highs.
        </p>

        <h2>Blocks</h2>
        <p>
          {BREAK_DAYS} days or more without a workout is a break. Between breaks, the
          atlas looks for the weeks where your mix of rep ranges or your weekly sets
          changed and stayed changed for at least four weeks. Steady training gives few
          blocks.
        </p>
      </main>
    </PageFrame>
  );
}
