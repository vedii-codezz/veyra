"use client";

import { useRef, useState } from "react";
import { budgetVerdict, exhibits, transactions as original } from "@/lib/finance";
import { useFinanceStore } from "@/store/finance";
import type { Transaction } from "@/types/finance";
import { EvidenceForm } from "./EvidenceForm";
import { day, money } from "./format";
import { Modal } from "./Modal";
import { Sheet } from "./Sheet";
import styles from "./casefile.module.css";

const overBudget = () => useFinanceStore.getState().metrics.budgetUsage
  .filter((budget) => budgetVerdict(budget) === "over").map((budget) => budget.category);

export function Evidence() {
  const transactions = useFinanceStore((state) => state.transactions);
  const budgetUsage = useFinanceStore((state) => state.metrics.budgetUsage);
  const [category, setCategory] = useState("ALL");
  const [dialog, setDialog] = useState<"add" | "restore" | null>(null);
  const [filed, setFiled] = useState<{ id: string; number: number; crossed?: string } | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const all = exhibits(transactions);
  const shown = category === "ALL" ? all : all.filter(({ entry }) => entry.category === category);
  const addedCount = transactions.length - original.length;

  const close = () => {
    const button = dialog === "add" ? addButton : restoreButton;
    setDialog(null);
    requestAnimationFrame(() => button.current?.focus());
  };

  function add(entry: Omit<Transaction, "id">) {
    const before = overBudget();
    useFinanceStore.getState().addTransaction(entry);
    const state = useFinanceStore.getState().transactions;
    if (category !== "ALL" && category !== entry.category) setCategory("ALL");
    setFiled({ id: state[0].id, number: state.length, crossed: overBudget().find((name) => !before.includes(name)) });
    close();
  }

  function restore() {
    useFinanceStore.getState().reset();
    setCategory("ALL");
    setFiled(null);
    close();
  }

  return (
    <Sheet title="Evidence">
      <div className={styles.controls}>
        <label>Show
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="ALL">All categories</option>
            <option>Income</option>
            {budgetUsage.map(({ category }) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <button ref={addButton} type="button" className={`${styles.button} ${styles.primary}`} onClick={() => setDialog("add")}>Add evidence</button>
        <button ref={restoreButton} type="button" className={styles.button} onClick={() => setDialog("restore")}>Restore the original file</button>
      </div>

      <div role="status">
        {filed && <p className={styles.filed}>Filed as evidence number {filed.number}.</p>}
        {filed?.crossed && (
          <p className={styles.crossed}>
            <span className={styles.over}>Over budget</span>
            <span>{filed.crossed} is now over its budget. <a href="#suspects">See the record</a></span>
          </p>
        )}
      </div>

      <table className={styles.log}>
        <caption>{shown.length} of {all.length} entries, latest filed first</caption>
        <thead><tr><th scope="col">No.</th><th scope="col">Date</th><th scope="col">What</th><th scope="col">Amount</th></tr></thead>
        <tbody>
          {shown.map(({ number, entry }) => (
            <tr key={entry.id} className={entry.id === filed?.id ? styles.new : undefined}>
              <th scope="row">{number}</th>
              <td><time dateTime={entry.date}>{day(entry.date)}</time></td>
              <td>
                {entry.title}
                <small>{entry.merchant !== entry.title && `${entry.merchant} · `}{entry.category}</small>
              </td>
              <td>{entry.type === "income" ? "+" : "−"}{money(entry.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length === 0 && <p className={styles.empty}>No evidence in this category.</p>}

      {dialog === "add" && (
        <Modal label="Add evidence" onClose={close}><EvidenceForm onAdd={add} onCancel={close} /></Modal>
      )}
      {dialog === "restore" && (
        <Modal label="Restore the original file?" onClose={close}>
          <p>
            {addedCount === 0 ? "You have not added any entries, so nothing will change."
              : `This deletes the ${addedCount === 1 ? "1 entry" : `${addedCount} entries`} you added. It cannot be undone.`}
          </p>
          <div className={styles.actions}>
            <button autoFocus type="button" className={styles.button} onClick={close}>Cancel</button>
            <button type="button" className={`${styles.button} ${styles.primary}`} onClick={restore}>
              {addedCount === 0 ? "Restore" : "Delete and restore"}
            </button>
          </div>
        </Modal>
      )}
    </Sheet>
  );
}
