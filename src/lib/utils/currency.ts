// Rupees in the Indian grouping, with a true minus sign.
export function formatCurrency(amount: number, { showDecimals = false }: { showDecimals?: boolean } = {}): string {
  const digits = showDecimals ? 2 : 0;
  const number = Math.abs(amount).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${amount < 0 ? "−" : ""}₹${number}`;
}

export function formatSignedNumber(value: number, decimals = 1, unit = ""): string {
  const magnitude = Math.abs(value).toFixed(decimals);
  const sign = Number(magnitude) === 0 ? "" : value < 0 ? String.fromCharCode(8722) : "+";
  return sign + magnitude + unit;
}
