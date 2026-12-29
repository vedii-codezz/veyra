"use client";

import { useState } from "react";
import { lastPurchaseDay, marginNotes, monthDays, monthStart, spentByDay } from "@/lib/finance";
import { useFinanceStore } from "@/store/finance";
import { day, money } from "./format";
import { Sheet } from "./Sheet";
import styles from "./casefile.module.css";

const dateOf = (number: number) => `${monthStart.slice(0, 8)}${String(number).padStart(2, "0")}`;
// Where a day sits on the line: the same sum the browser uses to place a 28px thumb.
const at = (number: number) => ({ left: `calc(14px + (100% - 28px) * ${(number - 1) / (monthDays - 1)})` });

export function Timeline() {
  const transactions = useFinanceStore((state) => state.transactions);
  const metrics = useFinanceStore((state) => state.metrics);
  const [picked, setPicked] = useState<number | null>(null);
  // Until a day is picked: the last one anything was bought on, where the total matches the summary.
  const current = picked ?? lastPurchaseDay(transactions);
  const { spent, invested, purchases } = spentByDay(transactions, current);
  const busy = new Set(transactions.filter((entry) => entry.type !== "income").map((entry) => Number(entry.date.slice(-2))));
  const long = day(dateOf(current), { weekday: "long", day: "numeric", month: "long" });

  return (
    <Sheet title="Timeline">
      <div className={styles.timeline}>
        <div>
          <p className={styles.lead}>Drag along the line, tap a day or use the arrow keys.</p>
          <div className={styles.line}>
            {Array.from(busy, (number) => <span key={number} aria-hidden="true" className={styles.mark} style={at(number)} />)}
            <input type="range" min={1} max={monthDays} value={current} aria-label="Day of August"
              aria-valuetext={`${long}: ${money(spent)} spent by then`} onChange={(event) => setPicked(Number(event.target.value))} />
            {[1, 8, 15, 22, monthDays].map((number) => <span key={number} aria-hidden="true" className={styles.number} style={at(number)}>{number}</span>)}
          </div>
          <div className={styles.steps}>
            <button type="button" className={styles.button} disabled={current === 1} onClick={() => setPicked(current - 1)}>‹ Day before</button>
            <button type="button" className={styles.button} disabled={current === monthDays} onClick={() => setPicked(current + 1)}>Day after ›</button>
          </div>
          <div aria-live="polite">
            <h2 className={styles.date}>{long}</h2>
            <dl className={styles.totals}>
              <div><dt>Spent by the end of this day</dt><dd>{money(spent)}</dd></div>
              <div><dt>Invested by then</dt><dd>{money(invested)}</dd></div>
            </dl>
            {purchases.length ? (
              <ul className={styles.bought}>
                {purchases.map((entry) => (
                  <li key={entry.id}><span>{entry.title}<small>{entry.category}</small></span><span>{money(entry.amount)}</span></li>
                ))}
              </ul>
            ) : <p className={styles.empty}>Nothing bought on this day.</p>}
          </div>
        </div>
        <aside aria-label="Spending notes" className={styles.notes}>
          {marginNotes(metrics, money).map((note) => <p key={note}>{note}</p>)}
        </aside>
      </div>
    </Sheet>
  );
}
