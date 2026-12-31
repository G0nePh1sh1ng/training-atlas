import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageFrame, PageLoading } from "@/components/site-layout";
import { getMissingOAuthConfiguration, isDemoMode } from "@/lib/hevy/config";
import { hasHevySession } from "@/lib/hevy/session";
import type { PageSearchParams } from "@/lib/hevy/source";

export const metadata: Metadata = { title: "Connect" };

const callbackErrors: Record<string, string> = {
  access_denied: "Hevy access was not approved. You can try connecting again.",
  invalid_state: "The sign-in request expired or could not be verified. Try again.",
  missing_code: "The sign-in did not finish. Try again.",
  oauth_error: "Hevy could not complete sign-in. Try again later.",
  session_setup_failed: "We could not start a secure session. Try again later.",
  token_exchange_failed: "Hevy did not confirm the sign-in. Try again.",
};

export default function ConnectPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  return (
    <PageFrame>
      <Suspense fallback={<PageLoading />}>
        <ConnectContent searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function ConnectContent({ searchParams }: { searchParams: PageSearchParams }) {
  await connection();
  const { error, done } = await searchParams;
  const code = Array.isArray(error) ? error[0] : error;
  const missing = [
    ...(isDemoMode() ? ["DEMO_MODE=false"] : []),
    ...getMissingOAuthConfiguration(),
  ];
  const ready = missing.length === 0;
  const connected = ready && (await hasHevySession().catch(() => false));

  return (
    <main className="page page--text">
      <h1>{connected ? "You are connected." : "Map your own training."}</h1>
      {code && callbackErrors[code] ? (
        <p className="alert" role="alert">
          {callbackErrors[code]}
        </p>
      ) : null}

      {done && !connected ? (
        <p className="alert" role="status">
          You are disconnected, and this app kept nothing. To withdraw access as well,
          open Apps and AI plugins in your Hevy profile settings.
        </p>
      ) : null}

      {connected ? (
        <div className="actions">
          <Link className="button" href="/">
            Open your atlas
          </Link>
          <form action="/api/hevy/disconnect" method="post">
            <button className="button button--quiet" type="submit">
              Disconnect
            </button>
          </form>
        </div>
      ) : ready ? (
        <>
          <p>
            Sign in with Hevy and approve access. Your atlas opens as soon as it loads.
          </p>
          <div className="actions">
            {/* A plain link: this route redirects to another site. */}
            <a className="button" href="/api/hevy/authorize">
              Continue to Hevy
            </a>
            <Link className="button button--quiet" href="/?demo=full">
              See the sample
            </Link>
          </div>
        </>
      ) : (
        <>
          <p>
            Connecting is not open yet. Until it is, you can explore everything with a
            sample athlete.
          </p>
          <div className="actions">
            <Link className="button" href="/?demo=full">
              See the sample
            </Link>
          </div>
          {process.env.NODE_ENV === "development" ? (
            <p className="alert">Developer note, still to set: {missing.join(", ")}</p>
          ) : null}
        </>
      )}

      <h2>What it asks Hevy for</h2>
      <ul>
        <li>Your workouts, to draw the timeline.</li>
        <li>Your exercise list, to know which muscles each exercise trains.</li>
        <li>Your profile, to show kg or lb the way you have it set.</li>
      </ul>
      <p>
        It only reads. It cannot add, edit or delete anything in Hevy, and no AI service
        or other person receives your data. Hevy also sends your username and profile
        picture, which are ignored. You need to be 16 or over.{" "}
        <Link href="/privacy">Read the privacy page</Link>.
      </p>
    </main>
  );
}
