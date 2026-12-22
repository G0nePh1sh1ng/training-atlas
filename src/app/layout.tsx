import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Rewind | Your training year, replayed",
    template: "%s | Rewind",
  },
  description:
    "A cinematic year-in-review concept for your Hevy training history, with a PR timeline and shareable recap cards.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
