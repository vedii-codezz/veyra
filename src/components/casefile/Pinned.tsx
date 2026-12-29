import { salaryCase } from "@/lib/finance";
import { formatCurrency } from "@/lib/utils/currency";
import { useFinanceStore } from "@/store/finance";
import styles from "./casefile.module.css";

// The story's rent receipt. Its amounts are read from the store's entries.
const rent = salaryCase().receipts[0];
const printed = new Date(rent.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const money = (amount: number) => formatCurrency(amount, { showDecimals: !Number.isInteger(amount) });

// Pinned to the inside cover, strung together. The story paints these on canvas; here they are HTML.
export function Pinned() {
  const transactions = useFinanceStore((state) => state.transactions);
  const amount = (id: string) => transactions.find((entry) => entry.id === id)!.amount;
  const total = rent.rows.reduce((sum, row) => sum + amount(row.entryId), 0);

  return (
    <div className={styles.pinned}>
      <svg aria-hidden="true" viewBox="0 0 220 672" className={styles.cord}>
        <path d="M92 392 L92 436 M189 303 Q208 190 214 16" />
      </svg>
      <div className={styles.envelope}>
        <p>Salary · Aug 2026</p>
        <p>{money(amount("salary"))}</p>
        <p>Paid into a/c 0095<br />Contents: none</p>
      </div>
      <div className={styles.receipt}>
        <p>{rent.shop}<br />{printed}</p>
        {rent.rows.map((row) => <p key={row.entryId}><span>{row.label}</span> <span>{money(amount(row.entryId))}</span></p>)}
        <p><span>Total</span> <span>{money(total)}</span></p>
        <p>Paid from a/c 0095</p>
      </div>
    </div>
  );
}

// The same string, carried along the top margin to the photo of You.
export function StringToPhoto() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none" className={styles.across}>
      <path d="M0 16 Q50 26 100 6" />
    </svg>
  );
}
