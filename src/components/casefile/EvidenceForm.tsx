"use client";

import { useRef, useState, type FormEvent } from "react";
import { budgets, isMonthDate, isValidEntry, monthEnd, monthStart } from "@/lib/finance";
import type { Transaction, TransactionCategory } from "@/types/finance";
import styles from "./casefile.module.css";

function defaultDate() {
  const today = new Date().toLocaleDateString("sv-SE");
  return isMonthDate(today) ? today : today < monthStart ? monthStart : monthEnd;
}

export function EvidenceForm({ onAdd, onCancel }: { onAdd: (entry: Omit<Transaction, "id">) => void; onCancel: () => void }) {
  const [type, setType] = useState<"expense" | "income">("expense");
  const [category, setCategory] = useState<TransactionCategory>("Food & Dining");
  const categoryTouched = useRef(false);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const title = String(fields.get("title") ?? "").trim();
    const entry = {
      title,
      merchant: String(fields.get("merchant") ?? "").trim() || title,
      amount: Number(fields.get("amount")),
      date: String(fields.get("date") ?? ""),
      type,
      category: type === "income" ? "Income" as const : category,
      oneOff: type === "expense" && fields.has("oneOff"),
    };
    if (!isValidEntry(entry)) {
      setError("Enter what it was, an amount above zero, and a date in August 2026.");
      return;
    }
    onAdd(entry);
  }

  return (
    <form onSubmit={submit} className={styles.form}>
      <fieldset>
        <legend>Type</legend>
        <label><input type="radio" name="type" checked={type === "expense"} onChange={() => setType("expense")} /> Expense</label>
        <label><input type="radio" name="type" checked={type === "income"} onChange={() => setType("income")} /> Income</label>
      </fieldset>
      <label>What was it<input autoFocus name="title" required /></label>
      <label>Paid to or from
        <input name="merchant" onChange={(event) => {
          if (!categoryTouched.current) setCategory(/\bair india\b/i.test(event.target.value) ? "Travel" : "Food & Dining");
        }} />
      </label>
      <label>Amount (₹)<input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required /></label>
      <label>Date<input name="date" type="date" defaultValue={defaultDate()} min={monthStart} max={monthEnd} required /></label>
      {type === "expense" && <>
        <label>Category
          <select name="category" value={category} onChange={(event) => {
            categoryTouched.current = true;
            setCategory(event.target.value as TransactionCategory);
          }}>
            {budgets.filter(({ category }) => category !== "Investments & Savings").map(({ category }) =>
              <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className={styles.check}><input name="oneOff" type="checkbox" /> One-off, not a regular expense</label>
      </>}
      {error && <p role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={onCancel}>Cancel</button>
        <button type="submit" className={`${styles.button} ${styles.primary}`}>Add to the log</button>
      </div>
    </form>
  );
}
