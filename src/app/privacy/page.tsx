import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageFrame } from "@/components/site-layout";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PageFrame>
      <main className="page page--text">
        <h1>Your training stays yours.</h1>
        <p>
          Training Atlas reads your Hevy log to draw your charts, because you asked it
          to by connecting. It does not keep a copy.
        </p>

        <h2>What it reads</h2>
        <p>
          Workout dates and titles, exercises, sets, reps and weights. The exercise
          list, for the muscles each one trains. Your weight unit. Hevy also sends your
          username and profile picture when you connect, which are ignored.
        </p>

        <h2>Where it goes</h2>
        <p>
          Our server passes your workouts from Hevy to your browser and drops notes,
          descriptions, photos and videos on the way. Every number is worked out in your
          browser. There is no database, and closing or reloading the page clears it.
          The company hosting the server handles the traffic, but no training data is
          stored there.
        </p>

        <h2>What stays on your device</h2>
        <p>
          Your Hevy sign-in, in an encrypted cookie that page scripts cannot read, for
          up to 30 days. Your choice of kg or lb. There are no analytics or advertising
          trackers.
        </p>

        <h2>What never happens</h2>
        <p>
          Your data is not sold, shared, combined with other people&apos;s, or used to
          train AI models. There is no AI in this app.
        </p>

        <h2>Leaving</h2>
        <p>
          Choose Disconnect on the Connect page to delete the sign-in from this browser.
          To end the access itself, open your profile settings in Hevy and remove
          Training Atlas under &quot;Apps and AI plugins&quot;. Nothing else is stored,
          so there is nothing more to delete.
        </p>
        <Suspense>
          <Contact />
        </Suspense>
      </main>
    </PageFrame>
  );
}

async function Contact() {
  await connection();
  const email = process.env.CONTACT_EMAIL?.trim();
  return email ? (
    <>
      <h2>Questions</h2>
      <p>
        Write to <a href={`mailto:${email}`}>{email}</a>.
      </p>
    </>
  ) : null;
}
