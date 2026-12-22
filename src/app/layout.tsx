import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: {
    default: "Rewind | Your lifting year on one plate",
    template: "%s | Rewind",
  },
  description:
    "Turn your Hevy training log into a short film of your year, a timeline of every record, and cards worth sharing.",
};

export const viewport: Viewport = {
  themeColor: "#101113",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html className={archivo.variable} lang="en">
      <body>{children}</body>
    </html>
  );
}
