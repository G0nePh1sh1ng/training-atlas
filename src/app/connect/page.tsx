import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageFrame, PageLoading } from "@/components/site-layout";
import { getMissingOAuthConfiguration } from "@/lib/hevy/config";
import { getHevySession } from "@/lib/hevy/session";
import type { PageSearchParams } from "@/lib/hevy/source";

export const metadata: Metadata = {
  title: "Connect",
};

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
  const { error } = await searchParams;
  const code = Array.isArray(error) ? error[0] : error;
  const callbackError = code ? callbackErrors[code] : undefined;
  const missing = getMissingOAuthConfiguration();
  const connected =
    missing.length === 0 && (await getHevySession().catch(() => null)) !== null;

  return (
    <main className="page page--narrow">
      <h1>{connected ? "You are connected." : "Connect Hevy."}</h1>
      {callbackError ? (
        <p className="alert" role="alert">
          {callbackError}
        </p>
      ) : null}

      {connected ? (
        <>
          <p className="lede">Your training log is ready to rewind.</p>
          <div className="actions">
            <Link className="button" href="/rewind">
              Watch your year
            </Link>
            <form action="/api/hevy/disconnect" method="post">
              <button className="button button--quiet" type="submit">
                Disconnect
              </button>
            </form>
          </div>
        </>
      ) : missing.length === 0 ? (
        <>
          <p className="lede">
            Sign in with Hevy, approve access, and your story starts as soon as your
            workouts load.
          </p>
          <div className="actions">
            {/* A plain link: this route redirects to another site. */}
            <a className="button" href="/api/hevy/authorize">
              Continue to Hevy
            </a>
            <Link className="button button--quiet" href="/rewind?demo=year">
              See a sample year
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="lede">
            Connecting is not open yet. Until it is, you can explore everything with a
            sample athlete.
          </p>
          <div className="actions">
            <Link className="button" href="/rewind?demo=year">
              See a sample year
            </Link>
          </div>
          {process.env.NODE_ENV === "development" ? (
            <p className="fine">
              Developer note, missing settings: {missing.join(", ")}
            </p>
          ) : null}
        </>
      )}

      <section className="promises">
        <h2>What Rewind does with your data</h2>
        <ul>
          <li>Reads your workouts. It never adds, edits or deletes anything.</li>
          <li>
            Builds your year in this browser tab, and forgets it when you close it.
          </li>
          <li>Leaves workout notes and photos behind.</li>
        </ul>
        <Link className="text-link" href="/privacy">
          Read the privacy page
        </Link>
      </section>
    </main>
  );
}
