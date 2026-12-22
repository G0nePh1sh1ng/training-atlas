"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LINKS = [
  { href: "/rewind", label: "Story" },
  { href: "/timeline", label: "Timeline" },
  { href: "/cards", label: "Cards" },
];

export function NavLinks() {
  const demo = useSearchParams().get("demo");
  const pathname = usePathname();
  return (
    <>
      {LINKS.map(({ href, label }) => (
        <Link
          aria-current={pathname === href ? "page" : undefined}
          href={demo ? `${href}?demo=${encodeURIComponent(demo)}` : href}
          key={href}
        >
          {label}
        </Link>
      ))}
      <Link
        aria-current={pathname === "/connect" ? "page" : undefined}
        className="nav-connect"
        href="/connect"
      >
        Connect
      </Link>
    </>
  );
}

export function PlainNavLinks() {
  return (
    <>
      {LINKS.map(({ href, label }) => (
        <Link href={href} key={href}>
          {label}
        </Link>
      ))}
      <Link className="nav-connect" href="/connect">
        Connect
      </Link>
    </>
  );
}
