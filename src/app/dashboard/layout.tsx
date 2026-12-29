import type { Metadata } from "next";

// The page is a client component, so its title lives here. Share cards keep the story's.
export const metadata: Metadata = {
  title: "Dashboard — VEYRA",
  description:
    "A cinematic personal finance and budget analysis experience for understanding spending, cash flow, savings and financial behaviour.",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
