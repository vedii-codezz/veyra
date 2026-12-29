"use client";

import { cashRetainedTarget } from "@/lib/finance";
import { formatCurrency, formatSignedNumber } from "@/lib/utils/currency";
import { useFinanceStore } from "@/store/finance";
import { Sheet } from "./Sheet";
import styles from "./casefile.module.css";

export function Summary() {
  const { income, consumption, invested, cashRetained, cashRetainedRate, health } = useFinanceStore((state) => state.metrics);

  // Paise on any line means paise on all four, so the column visibly adds up.
  const showDecimals = [income, consumption, invested, cashRetained].some((amount) => !Number.isInteger(amount));
  const money = (amount: number) => formatCurrency(amount, { showDecimals });
  const points = (value: number) => formatSignedNumber(value, Number.isInteger(value) ? 0 : 1, " points");
  const lists = [
    ["Raised the score", health.signals.filter((signal) => signal.points > 0)],
    ["Lowered the score", health.signals.filter((signal) => signal.points < 0)],
    ["No change", health.signals.filter((signal) => signal.points === 0)],
  ] as const;

  return (
    <Sheet title="Case summary">
      <figure className={styles.photo}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the story's own file, shown small */}
        <img src="/case/you.jpg" alt="The culprit: a dark figure holding a torch" width={640} height={760} />
        <figcaption className={styles.hand}>You.</figcaption>
      </figure>

      <table className={styles.ledger}>
        <caption>The money, August 2026</caption>
        <tbody>
          <tr><th scope="row">Money in</th><td>{money(income)}</td></tr>
          <tr><th scope="row">Money gone <small>spent</small></th><td>{money(-consumption)}</td></tr>
          <tr><th scope="row">Invested</th><td>{money(-invested)}</td></tr>
          <tr><th scope="row">Still in the bank</th><td>{money(cashRetained)}</td></tr>
        </tbody>
      </table>
      {cashRetained < 0 && <p className={styles.short}>More was spent and invested than came in.</p>}

      <section aria-labelledby="finding" className={styles.finding}>
        <h2 id="finding">Examiner’s finding</h2>
        <p className={styles.score}>
          VEYRA Score <strong>{health.score}</strong> out of 100
        </p>
        <p>
          Rated {health.tier.toLowerCase()}. {cashRetained < 0 ? "Outflows exceed monthly income." : cashRetainedRate < cashRetainedTarget
            ? "Cash retained is below target." : "Cash retained meets your target."}
          {" "}Every case starts at {health.base} points.
        </p>
        <div className={styles.signals}>
          {lists.filter(([, signals]) => signals.length).map(([heading, signals]) => (
            <div key={heading}>
              <h3>{heading}</h3>
              <ul>
                {signals.map((signal) => (
                  <li key={signal.id}>
                    <p><span>{signal.title}</span> <span>{points(signal.points)}</span></p>
                    <p>{signal.desc}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <p className={styles.stamp} aria-hidden="true">Case closed</p>
    </Sheet>
  );
}
