# Data model

[Finance types](../src/types/finance.ts):

```ts
type TransactionCategory =
  | "Food & Dining" | "Housing & Utilities" | "Transport & Fuel" | "Shopping & Lifestyle"
  | "Subscriptions & SaaS" | "Entertainment & Leisure" | "Health & Wellness"
  | "Investments & Savings" | "Travel" | "Other" | "Income"

interface Transaction {
  id: string
  title: string
  merchant: string
  amount: number       // rupees, to the paisa
  category: TransactionCategory
  date: string         // YYYY-MM-DD
  type: "expense" | "investment" | "income"
  oneOff?: boolean
  isRecurring?: boolean
  notes?: string
}

interface CategoryBudget { category: TransactionCategory; allocated: number }
```

The seed ledger, ten budgets and every calculation are in [the finance module](../src/lib/finance/index.ts). The rules are summarised in the [project README](../README.md#the-figures).

## Saved entries

The visitor's additions are a JSON array under `localStorage` key `veyra-demo-entries-v1`, newest first. The seed is never stored. On load, entries that fail validation or repeat an ID are ignored, and old income filed under `Other` becomes `Income`. The key and shape are the same as the dashboard this page replaced, so its entries still appear.
