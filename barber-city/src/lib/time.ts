// A "day" is a YYYY-MM-DD string in the shop's time zone, never the phone's: someone
// booking from abroad must see the hour the barber will see.
const LOCALE = 'fr-FR';
const cache = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = timeZone + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) cache.set(key, (f = new Intl.DateTimeFormat(LOCALE, { timeZone, ...options })));
  return f;
}

function wallClock(at: Date, tz: string) {
  const parts = formatter(tz, {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return { day: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

export const dayOf = (iso: string | Date, tz: string) => wallClock(new Date(iso), tz).day;
export const timeOf = (iso: string | Date, tz: string) => wallClock(new Date(iso), tz).time;
export const today = (tz: string) => dayOf(new Date(), tz);

/** Minutes since midnight for "HH:MM" or "HH:MM:SS". */
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const fromMinutes = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const noon = (day: string) => new Date(`${day}T12:00:00Z`);
export function addDays(day: string, n: number): string {
  const d = noon(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const daysBetween = (from: string, to: string) => Math.round((+noon(to) - +noon(from)) / 864e5);
/** 0 = Sunday, as in the database. */
export const weekdayOf = (day: string) => noon(day).getUTCDay();
export const startOfWeek = (day: string) => addDays(day, -((weekdayOf(day) + 6) % 7));
export const startOfMonth = (day: string) => `${day.slice(0, 7)}-01`;
export function addMonths(day: string, n: number): string {
  const d = noon(startOfMonth(day));
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
export const endOfMonth = (day: string) => addDays(addMonths(day, 1), -1);

/** The instant at which the shop's clock shows `time` on `day`. */
export function zonedToIso(day: string, time: string, tz: string): string {
  const target = Date.parse(`${day}T${time.slice(0, 5)}:00Z`);
  let guess = target;
  // Two passes settle the offset, including on the days the clocks change.
  for (let i = 0; i < 2; i++) {
    const seen = wallClock(new Date(guess), tz);
    guess += target - Date.parse(`${seen.day}T${seen.time}:00Z`);
  }
  return new Date(guess).toISOString();
}

export const capitalize = (text: string) => text.replace(/^./, (c) => c.toUpperCase());
// French writes days and months in lower case. A full date or a month with its year is always a heading here.
const standalone = (o: Intl.DateTimeFormatOptions, text: string) =>
  (o.weekday === 'long' && o.day) || (o.month === 'long' && !o.day && o.year) ? capitalize(text) : text;

export const formatDay = (day: string, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  standalone(options, formatter('UTC', options).format(noon(day)).replace(/(^|\s)1(?= \p{L})/u, '$11er'));

export function relativeDay(day: string, tz: string): string {
  const diff = daysBetween(today(tz), day);
  if (diff === 0) return 'Aujourd’hui';
  if (diff === 1) return 'Demain';
  if (diff === -1) return 'Hier';
  return capitalize(formatDay(day, diff > 1 && diff < 7 ? { weekday: 'long' } : undefined));
}

export function formatWhen(iso: string, tz: string): string {
  return `${relativeDay(dayOf(iso, tz), tz)} à ${timeOf(iso, tz)}`;
}

/** The same, for the middle of a sentence: "réservé demain à 10:15". */
export const whenInText = (iso: string, tz: string) => formatWhen(iso, tz).replace(/^./, (c) => c.toLowerCase());

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}

export const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const;
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** Six weeks at most, Monday first, with nulls for days outside the month. */
export function monthGrid(day: string): (string | null)[] {
  const first = startOfMonth(day);
  const lead = (weekdayOf(first) + 6) % 7;
  const total = daysBetween(first, addMonths(first, 1));
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: total }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  return cells;
}
