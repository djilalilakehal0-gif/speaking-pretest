const digits = (currency: string) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** 2800 → "28 €", 2850 → "28,50 €". Amounts are always stored in hundredths. */
export function formatMoney(cents: number, currency: string): string {
  const whole = cents % 100 === 0 || digits(currency) === 0;
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100).replace(/\u202f/g, '\u00a0'); // the narrow space is missing from the title font
}

/** For chart axes: 12,5 k €. */
export function formatCompact(cents: number, currency: string): string {
  if (Math.abs(cents) < 1_000_000) return formatMoney(Math.round(cents / 100) * 100, currency);
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }).format(cents / 100).replace(/\u202f/g, '\u00a0');
}

/** Reads "28", "28.5" or "28,50". Returns null for anything else. */
export function parseMoney(text: string): number | null {
  const m = /^\s*(\d{1,7})(?:[.,](\d{1,2}))?\s*$/.exec(text);
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null;
}
export const moneyInput = (cents: number) => (cents % 100 ? (cents / 100).toFixed(2).replace('.', ',') : String(cents / 100));

/** Change against the previous period, or null when there is nothing to compare with. */
export function change(now: number, before: number): number | null {
  return before > 0 ? Math.round(((now - before) / before) * 100) : null;
}

/** Axis ticks at 1, 2 or 5 times a power of ten, starting at zero. */
export function niceTicks(max: number, target = 3): number[] {
  if (max <= 0) return [0];
  const raw = max / target;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
