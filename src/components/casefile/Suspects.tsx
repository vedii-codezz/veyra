"use client";

import { useState } from "react";
import { budgetVerdict } from "@/lib/finance";
import { useFinanceStore } from "@/store/finance";
import { day, money } from "./format";
import { Sheet } from "./Sheet";
import styles from "./casefile.module.css";

// The story's three photos, where a category is the one they stood for.
const photos: Record<string, string> = {
  "Housing & Utilities": "rent", "Food & Dining": "food", "Entertainment & Leisure": "week",
};

export function Suspects() {
  const budgetUsage = useFinanceStore((state) => state.metrics.budgetUsage);
  const transactions = useFinanceStore((state) => state.transactions);
  const [open, setOpen] = useState<string | null>(null);
  // Investing is a target, not spending, so it comes last under its own heading.
  const isTarget = (budget: { category: string }) => budget.category === "Investments & Savings";
  const records = [...budgetUsage].sort((a, b) => Number(isTarget(a)) - Number(isTarget(b)) || b.percentage - a.percentage);
  const close = (button: HTMLButtonElement) => {
    setOpen(null);
    button.focus();
  };

  return (
    <Sheet title="Suspects">
      <p className={styles.lead}>One record for each budget, most used first, then the investment target. Open a record to see its entries.</p>
      <ol className={styles.records}>
        {records.map((budget, index) => {
          const verdict = budgetVerdict(budget);
          const entries = transactions.filter((entry) => entry.type !== "income" && entry.category === budget.category)
            .sort((a, b) => a.date.localeCompare(b.date));
          const isOpen = open === budget.category;
          const investing = isTarget(budget);
          const word = investing ? "target" : "budget";
          const Name = investing ? "h3" : "h2";
          return (
            <li key={budget.category} onKeyDown={(event) => {
              if (event.key === "Escape" && isOpen) close(event.currentTarget.querySelector("button")!);
            }}>
              {investing && <h2 className={styles.cleared}>Cleared</h2>}
              <Name>
                <button type="button" aria-expanded={isOpen} aria-controls={`record-${index}`}
                  onClick={() => setOpen(isOpen ? null : budget.category)}>
                  {photos[budget.category]
                    // eslint-disable-next-line @next/next/no-img-element -- the story's own file, shown small
                    ? <img src={`/case/${photos[budget.category]}.jpg`} alt="" width={640} height={760} />
                    : <span aria-hidden="true" className={styles.tag} />}
                  <span className={styles.who}>
                    <strong>{budget.category}</strong>
                    <span>{money(budget.spent)} of {money(budget.allocated)} {word}</span>
                    <span>{budget.spent === 0 ? "Nothing spent" : `${Number(budget.percentage.toFixed(1))}% of the ${word} ${word === "target" ? "reached" : "used"}`}</span>
                  </span>
                  {verdict === "over" && <span className={styles.over}>Over budget</span>}
                  {verdict === "close" && <span className={styles.pencil}>Close to the limit</span>}
                  {verdict === "met" && <span className={styles.pencil}>Target met</span>}
                </button>
              </Name>
              <div id={`record-${index}`} hidden={!isOpen} className={styles.record}>
                {entries.length ? (
                  <ul>
                    {entries.map((entry) => (
                      <li key={entry.id}>
                        <time dateTime={entry.date}>{day(entry.date)}</time>
                        <span>{entry.title}</span>
                        <span>{money(entry.amount)}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p>No entries filed under this budget.</p>}
                <button type="button" className={styles.button}
                  onClick={(event) => close(event.currentTarget.closest("li")!.querySelector("button")!)}>Close record</button>
              </div>
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}
