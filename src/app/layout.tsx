import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: { default: "Training Atlas", template: "%s | Training Atlas" },
  description:
    "Drag through your Hevy training history: a muscle heatmap that moves with time, your rep-range identity, estimated maxes and every plateau on one timeline.",
};

export const viewport: Viewport = { themeColor: "#fffdf6", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html className={archivo.variable} lang="en">
      <body>{children}</body>
    </html>
  );
}
