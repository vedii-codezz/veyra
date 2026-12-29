export type TransactionCategory =
  | "Food & Dining"
  | "Housing & Utilities"
  | "Transport & Fuel"
  | "Shopping & Lifestyle"
  | "Subscriptions & SaaS"
  | "Entertainment & Leisure"
  | "Health & Wellness"
  | "Investments & Savings"
  | "Travel"
  | "Other"
  | "Income";

export interface Transaction {
  id: string;
  title: string;
  merchant: string;
  amount: number;
  category: TransactionCategory;
  date: string; // YYYY-MM-DD
  type: "expense" | "investment" | "income";
  oneOff?: boolean;
  isRecurring?: boolean;
  notes?: string;
}

export interface CategoryBudget {
  category: TransactionCategory;
  allocated: number;
}
