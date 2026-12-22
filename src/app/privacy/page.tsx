import type { Metadata } from "next";
import { PageFrame } from "@/components/site-layout";

export const metadata: Metadata = {
  title: "Privacy",
};

export default function PrivacyPage() {
  return (
    <PageFrame>
      <main className="page page--narrow prose">
        <h1>Privacy</h1>
        <p className="lede">
          Rewind reads your training log to draw your year. It does not keep a copy.
        </p>

        <h2>What we read</h2>
        <p>
          When you connect Hevy, we read your workouts, the exercise list that says
          which muscles each lift trains, and your preferred weight unit. We never write
          to your account.
        </p>

        <h2>Where it goes</h2>
        <p>
          Our server passes your workouts from Hevy to your browser and removes notes,
          descriptions and media on the way. The story, timeline and cards are worked
          out in your browser tab. There is no database, and nothing is left once you
          close or reload the tab.
        </p>

        <h2>What stays on your device</h2>
        <p>
          Your sign-in is kept in an encrypted cookie that page scripts cannot read.
          Your choice of kg or lb is saved in your browser. There are no analytics or
          advertising trackers.
        </p>

        <h2>Sharing</h2>
        <p>
          Cards are images made in your browser. They leave your device only if you
          share them, and they show only the numbers you pick.
        </p>

        <h2>What we never do</h2>
        <p>
          We do not sell your data, share it with third parties, or use it to train AI
          models.
        </p>

        <h2>Disconnecting</h2>
        <p>
          Choose Disconnect on the Connect page to delete the sign-in cookie. As nothing
          else is stored, there is nothing further to delete.
        </p>
      </main>
    </PageFrame>
  );
}
