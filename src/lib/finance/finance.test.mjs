import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetVerdict, deriveFinance, exhibits, lastPurchaseDay, marginNotes, salaryCase, scoreNotes, spentByDay, transactions } from "./index.ts";

import { formatSignedNumber } from "../utils/currency.ts";

const metrics = deriveFinance(transactions);

test("cash retained is income less spending and investing", () => {
  assert.equal(metrics.cashRetained, metrics.income - metrics.consumption - metrics.invested);
  assert.equal(metrics.cashRetained, 17920);
});

test("weekend premium comes from the two daily averages", () => {
  assert.equal(metrics.weekendPremiumPct, (metrics.weekendAvg / metrics.weekdayAvg - 1) * 100);
});

test("score equals the base plus its displayed signal points", () => {
  assert.equal(metrics.health.score, metrics.health.base + metrics.health.signals.reduce((total, signal) => total + signal.points, 0));
});

test("micro insight is backed by 14 expenses below 300 totalling 3840", () => {
  assert.equal(metrics.microPurchases.count, 14);
  assert.ok(metrics.microPurchases.entries.every(({ amount }) => amount < 300));
  assert.equal(metrics.microPurchases.total, 3840);
  assert.equal(metrics.microPurchases.share, 3840 / metrics.consumption * 100);
});

test("a one-off can create a deficit without changing stability", () => {
  const next = deriveFinance([...transactions, {
    id: "test-one-off", amount: 24000, type: "expense", category: "Food & Dining",
    date: "2026-08-31", title: "One-off meal", merchant: "Test", oneOff: true,
  }]);
  assert.equal(next.cashRetained, -6080);
  assert.ok(next.cashRetainedRate < 0);
  assert.equal(next.health.signals.find(({ id }) => id === "stability").points,
    metrics.health.signals.find(({ id }) => id === "stability").points);
  assert.equal(next.budgetUsage.find(({ category }) => category === "Food & Dining").status, "exceeded");
});

test("additional income increases cash retained without contributing to outflows", () => {
  const next = deriveFinance([...transactions, {
    id: "test-pay", amount: 250, type: "income", category: "Income",
    date: "2026-08-31", title: "Extra pay", merchant: "Test",
  }]);
  assert.equal(next.cashRetained, metrics.cashRetained + 250);
  assert.equal(next.deployed, metrics.deployed);
  assert.equal(next.microPurchases.total, metrics.microPurchases.total);
});

test("budget warning starts above 90 percent and breach starts above the cap", () => {
  for (const [amount, status] of [[1800, "healthy"], [1801, "warning"], [2000, "warning"], [2001, "exceeded"]]) {
    const result = deriveFinance([...transactions, {
      id: "cap-threshold", amount, type: "expense", category: "Other",
      date: "2026-08-22", title: "Cap threshold", merchant: "Test",
    }]);
    assert.equal(result.budgetUsage.find(({ category }) => category === "Other").status, status);
  }
});

test("benchmark delta uses a single sign and points", () => {
  assert.equal(formatSignedNumber(metrics.cashRetainedRate - 30, 1, " pts"), String.fromCharCode(8722) + "11.1 pts");
  assert.equal(formatSignedNumber(2, 1, " pts"), "+2.0 pts");
  assert.equal(formatSignedNumber(-0.001, 1, " pts"), "0.0 pts");
  assert.equal(metrics.health.base, 50);
  assert.ok(metrics.health.signals.find(({ id }) => id === "retention").points < 0);
});

test("Flight to Mumbai breaches Travel and lowers the score", () => {
  const flight = {
    id: "flight-test", title: "Flight to Mumbai", merchant: "Air India",
    type: "expense", amount: 24000, category: "Travel", date: "2026-08-31",
  };
  const next = deriveFinance([...transactions, flight]);
  assert.equal(next.cashRetained, -6080);
  assert.ok(next.cashRetainedRate < 0);
  assert.ok(next.health.score < metrics.health.score);
  const travel = next.budgetUsage.find(({ category }) => category === "Travel");
  assert.equal(travel.percentage, 480);
  assert.equal(travel.status, "exceeded");
  assert.equal(travel.spent, 24000);
});

test("the salary case splits August's spending with nothing counted twice", () => {
  const c = salaryCase();
  assert.deepEqual(
    [c.salary, c.totalGone, c.rent, c.food, c.weekend, c.everythingElse, c.invested, c.inBank],
    [95000, 52080, 22000, 8940, 6630, 14510, 25000, 17920],
  );
  assert.equal(c.rent + c.food + c.weekend + c.everythingElse, c.totalGone);
  const ids = Object.values(c.entries).flat().map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(c.entries.food.some(({ id }) => id === "tx-15"), "weekend brunch belongs to Food");
  assert.deepEqual([c.rentDay, c.foodCount, c.weekendCount, c.busiestFoodDay, c.busiestFoodCount], [1, 10, 3, 7, 3]);
});

test("case receipts are printed from the seed, one date and one purchase each", () => {
  const { receipts } = salaryCase();
  const rows = receipts.flatMap((receipt) => receipt.rows.map((row) => ({ ...row, printed: receipt.date })));
  assert.equal(new Set(rows.map(({ entryId }) => entryId)).size, rows.length);
  for (const row of rows) {
    assert.equal(row.date, row.printed);
    assert.equal(row.amount, transactions.find(({ id }) => id === row.entryId).amount);
  }
});

test("score notes only claim what the figures show", () => {
  const notes = (entries) => scoreNotes(deriveFinance(entries), String);
  const seed = notes(transactions);
  assert.equal(seed.retention.note, "You kept 18.9% of your income in the bank. The target is 30%.");
  assert.equal(seed.budget.note, "You stayed within budget in all 10 categories.");
  assert.equal(seed.investment.note, "You invested 25000, meeting your 25000 target.");
  const over = notes([...transactions, { id: "x", title: "x", merchant: "x", amount: 90000, category: "Other", type: "expense", date: "2026-08-20" }]);
  assert.match(over.retention.note, /nothing was left over/);
  assert.equal(over.budget.note, "You stayed within budget in 9 of 10 categories.");
  const none = notes([]);
  assert.match(none.retention.note, /No money came in/);
  assert.match(none.stability.note, /No money came in/);
  assert.equal(none.investment.note, "You invested 0 of your 25000 monthly target.");
});

const added = (id, date, amount = 10) => ({ id, title: id, merchant: id, amount, category: "Other", type: "expense", date });

test("the running total splits spending from investing and ends where the summary does", () => {
  const last = lastPurchaseDay(transactions);
  assert.equal(last, 23);
  assert.equal(spentByDay(transactions, 31).spent, metrics.consumption);
  assert.equal(spentByDay(transactions, 31).invested, metrics.invested);
  assert.deepEqual(spentByDay(transactions, 1), { spent: 22000, invested: 0, purchases: transactions.filter(({ id }) => id === "tx-01") });
});

test("evidence numbers stay put when entries are added", () => {
  const seed = exhibits(transactions);
  assert.equal(seed.length, transactions.length);
  assert.equal(seed.at(-1).number, 1);
  // the store prepends, newest first
  const next = exhibits([added("second", "2026-08-02"), added("first", "2026-08-30"), ...transactions]);
  assert.deepEqual(next.slice(0, 2).map(({ number, entry }) => [number, entry.id]), [[35, "second"], [34, "first"]]);
  assert.deepEqual(next.slice(2), seed);
});

test("budget verdicts: close from 90%, over only above the limit, investing is a target", () => {
  const verdict = (spent, category = "Other") => budgetVerdict({ category, spent, allocated: 100 });
  assert.deepEqual([89.99, 90, 100, 100.01].map((spent) => verdict(spent)), [null, "close", "close", "over"]);
  assert.deepEqual([99, 100, 200].map((spent) => verdict(spent, "Investments & Savings")), [null, "met", "met"]);
});

test("margin notes read their figures and cope with nothing to compare", () => {
  const notes = marginNotes(metrics, String);
  assert.equal(notes[1], "14 buys under 300: 7.4% of spending.");
  const empty = marginNotes(deriveFinance([]), String);
  assert.match(empty[0], /can't be compared/);
  assert.equal(empty[3], "0 subscriptions: 0.");
});

test("daily extras divide by every weekend day and weekday in August, not the days so far", () => {
  assert.equal(Math.round(metrics.weekendAvg), 571); // 10 weekend days
  assert.equal(Math.round(metrics.weekdayAvg), 624); // 21 weekdays
  const lunch = { id: "late", title: "Lunch", merchant: "Cafe", amount: 210, category: "Food & Dining", type: "expense", date: "2026-08-31" };
  const next = deriveFinance([lunch, ...transactions]);
  assert.equal(next.weekdayAvg, metrics.weekdayAvg + 10);
  assert.equal(next.weekendAvg, metrics.weekendAvg);
});

test("the food note states what was spent and forecasts nothing", () => {
  assert.equal(marginNotes(metrics, String)[2], "Food: 8940 spent of the 12000 budget.");
  assert.doesNotMatch(marginNotes(metrics, String).join(" "), /pace|would|yet/);
});
