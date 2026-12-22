import Link from "next/link";
import { Suspense } from "react";
import { NavLinks, PlainNavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <PlateMark />
        Rewind
      </Link>
      <nav aria-label="Main navigation" className="nav-links">
        <Suspense fallback={<PlainNavLinks />}>
          <NavLinks />
        </Suspense>
      </nav>
    </header>
  );
}

/** Half weight plate, half tape reel. */
function PlateMark() {
  return (
    <svg aria-hidden="true" height="26" viewBox="0 0 26 26" width="26">
      <circle cx="13" cy="13" fill="#f4f3ee" r="13" />
      <circle cx="13" cy="13" fill="#101113" r="2.6" />
      <circle cx="13" cy="6.4" fill="#e5383b" r="2.9" />
      <circle cx="18.7" cy="16.3" fill="#2f7bea" r="2.9" />
      <circle cx="7.3" cy="16.3" fill="#d9a300" r="2.9" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>
        An independent project for people who log their training in Hevy. Not made or
        endorsed by Hevy.
      </span>
      <Link className="text-link" href="/privacy">
        Privacy
      </Link>
    </footer>
  );
}

export function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}

export function PageLoading() {
  return (
    <div aria-label="Loading" className="page-loading" role="status">
      <span className="reel" />
    </div>
  );
}
