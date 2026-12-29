import type { Metadata } from "next";
import { Courier_Prime, Covered_By_Your_Grace } from "next/font/google";
import { CaseStory } from "@/components/case/CaseStory";
import { salaryCase } from "@/lib/finance";

// No generated fallback face: the preview falls back to Courier New, and so must the canvas text.
const courier = Courier_Prime({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-case",
  adjustFontFallback: false,
  fallback: ["Courier New", "monospace"],
});
const grace = Covered_By_Your_Grace({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-case-hand",
  adjustFontFallback: false,
  fallback: ["cursive"],
});

export const metadata: Metadata = { title: "Who Killed My Salary? — VEYRA" };

const figures = salaryCase();

export default function Home() {
  return (
    <div className={`${courier.variable} ${grace.variable}`}>
      <CaseStory figures={figures} fonts={{ mono: courier.style.fontFamily, hand: grace.style.fontFamily }} />
    </div>
  );
}
