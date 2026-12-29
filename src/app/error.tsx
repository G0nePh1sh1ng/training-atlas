"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="message">
      <h1>This page did not load.</h1>
      <p>Your Hevy data has not been changed. Try again.</p>
      <button className="button" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
