import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <svg aria-hidden="true" height="26" viewBox="0 0 26 26" width="26">
          <rect fill="#a5d3d6" height="26" rx="6" width="26" />
          <path d="M4 17c2-7 5-10 9-10s8 3 9 9-4 7-9 7-10-1-9-6z" fill="#fffdf6" />
          <path d="M8 16c1-4 3-5 5.5-5s4.5 2 4.5 5-2 4-5 4-5.5-1-5-4z" fill="#f3a27f" />
          <path
            d="M11 16c.5-2 1.5-2.5 2.5-2.5S15.5 14.5 15.5 16s-1 2-2.2 2S10.8 17.5 11 16z"
            fill="#b0303b"
          />
        </svg>
        Training Atlas
      </Link>
      <nav aria-label="Main navigation">
        <Link href="/method">How it works</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/connect">Connect</Link>
      </nav>
    </header>
  );
}

export function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
      <footer className="site-footer">
        An independent project for people who log their training in Hevy. Not made or
        endorsed by Hevy.
      </footer>
    </>
  );
}

export function PageLoading() {
  return (
    <div className="message" role="status">
      <progress aria-label="Loading" />
    </div>
  );
}
