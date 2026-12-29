import { Courier_Prime, Covered_By_Your_Grace } from "next/font/google";

// No generated fallback face: the preview falls back to Courier New, and so must the canvas text.
export const courier = Courier_Prime({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-case",
  adjustFontFallback: false,
  fallback: ["Courier New", "monospace"],
});
export const grace = Covered_By_Your_Grace({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-case-hand",
  adjustFontFallback: false,
  fallback: ["cursive"],
});
