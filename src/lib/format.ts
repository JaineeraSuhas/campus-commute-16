// Prices are in Indian rupees. Payment happens between rider and driver; the app only shows the amount.
export const formatPrice = (value: number | string | null | undefined) => {
  const n = Number(value ?? 0);
  return `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
};
