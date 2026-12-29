import type { Metadata } from "next";
import { courier, grace } from "@/components/case/fonts";
import { CaseFile } from "@/components/casefile/CaseFile";

// Share cards keep the story's.
export const metadata: Metadata = {
  title: "Case file — VEYRA",
  description: "The case file on August 2026: money in, money gone, what was invested, what is left, and the VEYRA Score.",
};

export default function CaseFilePage() {
  return (
    <div className={`${courier.variable} ${grace.variable}`}>
      <CaseFile />
    </div>
  );
}
