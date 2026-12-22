"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="message">
      <h1>This page did not load.</h1>
      <p role="alert">Something broke on our side. Your Hevy log is not affected.</p>
      <button className="button" onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
