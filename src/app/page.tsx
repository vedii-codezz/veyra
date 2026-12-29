import { CaseStory } from "@/components/case/CaseStory";
import { courier, grace } from "@/components/case/fonts";
import { salaryCase } from "@/lib/finance";

const figures = salaryCase();

export default function Home() {
  return (
    <div className={`${courier.variable} ${grace.variable}`}>
      <CaseStory figures={figures} fonts={{ mono: courier.style.fontFamily, hand: grace.style.fontFamily }} />
    </div>
  );
}
