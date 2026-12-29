"use client";

import { scoreNotes } from "@/lib/finance";
import { formatCurrency, formatSignedNumber } from "@/lib/utils/currency";
import { useFinanceStore } from "@/store/finance";
import { Sheet } from "./Sheet";
import styles from "./casefile.module.css";

export function Summary() {
  const metrics = useFinanceStore((state) => state.metrics);
  const { income, consumption, invested, cashRetained, health } = metrics;

  // Paise on any line means paise on all four, so the column visibly adds up.
  const showDecimals = [income, consumption, invested, cashRetained].some((amount) => !Number.isInteger(amount));
  const money = (amount: number) => formatCurrency(amount, { showDecimals });
  const points = (value: number) => formatSignedNumber(value, Number.isInteger(value) ? 0 : 1, " points");
  const notes = scoreNotes(metrics, money);
  const lists = [
    ["Points added", health.signals.filter((signal) => signal.points > 0)],
    ["Points taken away", health.signals.filter((signal) => signal.points < 0)],
    ["No change", health.signals.filter((signal) => signal.points === 0)],
  ] as const;
  const [first, ...rest] = lists.filter(([, signals]) => signals.length).map(([heading, signals]) => (
    <div key={heading}>
      <h3>{heading}</h3>
      <ul>
        {signals.map((signal) => (
          <li key={signal.id}>
            <p><span>{notes[signal.id as keyof typeof notes].title}</span> <span>{points(signal.points)}</span></p>
            <p>{notes[signal.id as keyof typeof notes].note}</p>
          </li>
        ))}
      </ul>
    </div>
  ));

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
          Rated {health.tier.toLowerCase()}. Starts at {health.base}, then adds or takes points:
        </p>
        <div className={styles.signals}>
          {first}
          {/* The stamp ends the last column, in the flow, so it can never lie over a note. */}
          <div className={styles.closing}>
            {rest}
            <div className={styles.seal}><p className={styles.stamp} aria-hidden="true">Case closed</p></div>
          </div>
        </div>
      </section>
    </Sheet>
  );
}
