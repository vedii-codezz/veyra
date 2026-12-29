"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { SalaryCase } from "@/lib/finance";
import { formatCurrency } from "@/lib/utils/currency";
import styles from "./case.module.css";

const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const ordinal = (day: number) => `${day}${[, "st", "nd", "rd"][day % 100 > 10 && day % 100 < 14 ? 0 : day % 10] ?? "th"}`;

export function CaseStory({ figures, fonts }: { figures: SalaryCase; fonts: { mono: string; hand: string } }) {
  const container = useRef<HTMLDivElement>(null);
  const { salary, totalGone, invested, inBank, rent, food, weekend } = figures;
  const money = (amount: number) => formatCurrency(amount);
  const suspects = [
    { id: "rent", name: "Rent", took: rent, paid: "No sign of a break-in, though. Paid from account 0095." },
    { id: "food", name: "Food", took: food, paid: `${capital(words[figures.foodCount])} orders in August. Every one paid from account 0095.` },
    { id: "week", name: "The Weekend", took: weekend, paid: `Out ${words[figures.weekendCount]} weekends in August. Always on account 0095.` },
  ];

  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    const element = container.current!;
    import("./room").then(({ createRoom }) => {
      if (!left) stop = createRoom(element, figures, { mono: fonts.mono, hand: fonts.hand });
    }).catch((error) => {
      element.dataset.state = "error";
      console.error(error);
    });
    return () => {
      left = true;
      stop?.();
    };
  }, [figures, fonts.mono, fonts.hand]);

  return (
    <div ref={container} className={styles.story} data-state="loading" data-who="rent">
      <h1>Who killed my salary?</h1>
      <div className={styles.message} role="status">
        <span>Finding the torch…</span>
        <span>The evidence did not load. Please refresh.</span>
      </div>
      <button type="button" role="switch" aria-checked="false" aria-label="Sound" className={styles.sound} data-sound>
        <span>Sound on</span><span>Sound off</span>
      </button>
      <div className={styles.beats}>
        <section>
          <p data-cap>
            On the 1st of August, {money(salary)} walked into this room.
            <small>Aim the torch with your <span className={styles.mouse}>mouse</span><span className={styles.touch}>finger</span>. Scroll to follow the case.</small>
          </p>
        </section>
        <section><p data-cap>By the 31st, {money(totalGone)} of it was gone. No forced entry. Just an empty envelope.</p></section>
        <section><p data-cap>The rest has an alibi. {money(invested)} was invested, and {money(inBank)} is still in the bank.</p></section>
        <section><p data-cap>Rent. Came on the {ordinal(figures.rentDay)}, took {money(rent)} and left a receipt.</p></section>
        <section><p data-cap>Food. Rang the bell {words[figures.busiestFoodCount]} times on the {ordinal(figures.busiestFoodDay)}.</p></section>
        <section><p data-cap>The Weekend. Nobody has ever seen it on a Monday.</p></section>
        <section><p data-cap>And one photo nobody has turned over.</p></section>
        <section>
          <div data-cap>
            <p>{money(totalGone)} is missing. Who took it?</p>
            <div>{suspects.map(({ id, name }) => <button key={id} type="button" value={id}>{name}</button>)}</div>
          </div>
        </section>
        <section>
          <p data-cap aria-live="polite">
            {suspects.map(({ id, name, took }) => (
              <span key={id} data-for={id}>{name} admits to {money(took)}. Lock it up, and {money(totalGone - took)} is still missing.</span>
            ))}
          </p>
        </section>
        <section><p data-cap>{suspects.map(({ id, paid }) => <span key={id} data-for={id}>{paid}</span>)}</p></section>
        <section><p data-cap>The same account on every receipt. The one your salary walked into.</p></section>
        <section><p data-cap>It was you.</p></section>
        <section>
          <div data-cap>
            <p>In your defence, you also hid {money(invested)} where nobody could spend it.</p>
            <div>
              <button type="button" data-again>Accuse someone else</button>
              <Link href="/dashboard">See the whole month on the dashboard</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
