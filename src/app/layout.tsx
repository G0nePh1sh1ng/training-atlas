import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Training Atlas | Data visualization",
    template: "%s | Training Atlas",
  },
  description: "An explorable analyst view of training history, with muscle heatmaps, identity bands, e1RM trends, plateau markers, and filters.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

