import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import PreviewShell from "./PreviewShell";
import "./preview.css";

const din = localFont({
  src: [
    { path: "./fonts/D-DIN.otf", weight: "400" },
    { path: "./fonts/D-DIN-Bold.otf", weight: "700" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Nwodor",
    template: "%s | Nwodor",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { viewportFit: "cover" };

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  // The shared layout keeps the entrance animation and navigation alive across tabs.
  return <PreviewShell fontClass={din.className}>{children}</PreviewShell>;
}
