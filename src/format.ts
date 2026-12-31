export const priceFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
export const amountFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const numberFormat = new Intl.NumberFormat('id-ID');
export const timeFormat = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const preciseTimeFormat = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

export function formatSafe(
  formatter: Intl.NumberFormat,
  value: number,
  fallback = '—',
): string {
  if (!Number.isFinite(value)) return fallback;
  return formatter.format(value === 0 ? 0 : value);
}
