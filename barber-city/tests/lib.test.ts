import { describe, expect, it } from 'vitest';

import { chunked } from '@/lib/chunks';
import { toCsv } from '@/lib/csv';
import { errorText } from '@/lib/errors';
import { change, formatMoney, moneyInput, niceTicks, parseMoney } from '@/lib/money';
import { addDays, addMonths, dayOf, endOfMonth, formatDay, formatDuration, monthGrid, startOfWeek, timeOf, zonedToIso } from '@/lib/time';

describe('time', () => {
  it('uses the shop clock, not the device clock', () => {
    expect(dayOf('2026-12-25T23:30:00Z', 'Europe/Madrid')).toBe('2026-12-26');
    expect(timeOf('2026-12-25T23:30:00Z', 'Europe/Madrid')).toBe('00:30');
    expect(timeOf('2026-12-25T23:30:00Z', 'America/New_York')).toBe('18:30');
  });
  it('converts shop time to an instant on both sides of a clock change', () => {
    expect(zonedToIso('2027-03-27', '09:00', 'Europe/Madrid')).toBe('2027-03-27T08:00:00.000Z');
    expect(zonedToIso('2027-03-28', '09:00', 'Europe/Madrid')).toBe('2027-03-28T07:00:00.000Z');
    expect(zonedToIso('2026-12-25', '00:00', 'Asia/Kolkata')).toBe('2026-12-24T18:30:00.000Z');
  });
  it('does calendar arithmetic', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-01');
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29');
    expect(startOfWeek('2026-12-27')).toBe('2026-12-21'); // Sunday belongs to the week before
    const grid = monthGrid('2026-12-25');
    expect(grid.length % 7).toBe(0);
    expect(grid.indexOf('2026-12-01')).toBe(1); // a Tuesday
    expect(formatDuration(75)).toBe('1 h 15 min');
  });
});

it('writes dates the French way', () => {
  expect(formatDay('2027-01-01')).toBe('ven. 1er janv.');
  expect(formatDay('2026-12-25', { weekday: 'long', day: 'numeric', month: 'long' })).toBe('Vendredi 25 décembre');
  expect(formatDay('2026-12-01', { month: 'long', year: 'numeric' })).toBe('Décembre 2026');
  expect(formatDay('2026-12-21', { day: 'numeric', month: 'short', year: 'numeric' })).toBe('21 déc. 2026');
});

describe('money', () => {
  it('formats and parses', () => {
    expect(formatMoney(2800, 'EUR')).toBe('28 €');
    expect(formatMoney(2850, 'EUR')).toBe('28,50 €');
    expect([parseMoney('28'), parseMoney('28,5'), parseMoney(' 0.05 ')]).toEqual([2800, 2850, 5]);
    expect([parseMoney('-3'), parseMoney('1.234'), parseMoney('abc'), parseMoney('')]).toEqual([null, null, null, null]);
    expect(moneyInput(2850)).toBe('28,50');
  });
  it('picks clean axis ticks', () => {
    expect(niceTicks(0)).toEqual([0]);
    expect(niceTicks(43000)).toEqual([0, 20000, 40000, 60000]);
    expect(change(120, 100)).toBe(20);
    expect(change(120, 0)).toBeNull();
  });
});

it('escapes CSV and disarms formulas', () => {
  expect(toCsv([['a;b', '=1+1', 'say "hi"', -5.5]])).toBe('"a;b";\'=1+1;"say ""hi""";-5,5\r\n');
});

it('never shows a raw database message', () => {
  expect(errorText({ message: 'slot_taken' })).toMatch(/vient d’être pris/);
  expect(errorText({ message: 'duplicate key value violates…' })).toMatch(/n’a pas fonctionné/);
});

it('stores long sessions in chunks and cleans up after shorter ones', async () => {
  const map = new Map<string, string>();
  const s = chunked({ get: async (k) => map.get(k) ?? null, set: async (k, v) => void map.set(k, v), remove: async (k) => void map.delete(k) }, 10);
  await s.setItem('k', 'x'.repeat(35));
  expect(await s.getItem('k')).toBe('x'.repeat(35));
  await s.setItem('k', 'short');
  expect(await s.getItem('k')).toBe('short');
  expect(map.size).toBe(2);
  await s.removeItem('k');
  expect(map.size).toBe(0);
});
