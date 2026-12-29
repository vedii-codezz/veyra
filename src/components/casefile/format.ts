import { formatCurrency } from "@/lib/utils/currency";

export const money = (amount: number) => formatCurrency(amount, { showDecimals: !Number.isInteger(amount) });
export const day = (date: string, options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" }) =>
  new Date(date).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
