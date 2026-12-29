# Internal API

There is no HTTP API.

## Finance store

[`useFinanceStore`](../src/store/finance.ts): `transactions` (additions first, newest first, then the seed), `budgets`, `metrics` (the result of `deriveFinance`), `storageError`, `addTransaction(entry)`, `hydrate()`, `reset()`.

## [Finance module](../src/lib/finance/index.ts)

| Export | Returns |
| --- | --- |
| `transactions`, `budgets`, `monthStart`, `monthEnd`, `monthDays`, `cashRetainedTarget`, `microThreshold` | The seed and settings. |
| `deriveFinance(entries)` | Totals, budget usage, score and the figures behind the notes. |
| `isValidEntry(entry)`, `isMonthDate(text)`, `weekday(date)` | Validation and dates. |
| `spentByDay(entries, day)` | `{ spent, invested, purchases }` up to and on a day. |
| `lastPurchaseDay(entries)` | The last day anything was bought. |
| `exhibits(entries)` | `{ number, entry }`, latest filed first. |
| `budgetVerdict(budget)` | `"over"`, `"close"`, `"met"` or `null`. |
| `scoreNotes(metrics, money)` | A heading and plain sentence for each score signal. |
| `marginNotes(metrics, money)` | The timeline's four notes. |
| `salaryCase()` | The story's figures, from the seed only. |

[Formatters](../src/lib/utils/currency.ts): `formatCurrency(amount, { showDecimals })` in Indian grouping, and `formatSignedNumber(value, decimals, unit)`.
