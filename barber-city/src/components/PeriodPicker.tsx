import { useState } from 'react';
import { View } from 'react-native';

import { addDays, addMonths, endOfMonth, formatDay, startOfMonth, startOfWeek, today } from '@/lib/time';
import { space } from '@/theme';

import { Segmented } from './bits';
import { MonthHead } from './MonthGrid';

type Span = 'day' | 'week' | 'month';
export type Period = { span: Span; from: string; to: string };

function make(span: Span, day: string): Period {
  if (span === 'day') return { span, from: day, to: day };
  if (span === 'week') return { span, from: startOfWeek(day), to: addDays(startOfWeek(day), 6) };
  return { span, from: startOfMonth(day), to: endOfMonth(day) };
}

export function usePeriod(tz: string, span: Span = 'month') {
  return useState<Period>(() => make(span, today(tz)));
}

/** One control for a whole report: day, week or month, with arrows to step through them. */
export function PeriodPicker({ value, onChange, tz }: { value: Period; onChange: (p: Period) => void; tz: string }) {
  const { span, from, to } = value;
  const move = (n: number) => onChange(make(span, span === 'month' ? addMonths(from, n) : addDays(from, n * (span === 'week' ? 7 : 1))));
  const now = today(tz);
  const title = span === 'day' ? formatDay(from, { weekday: 'long', day: 'numeric', month: 'long' })
    : span === 'week' ? `${formatDay(from, { day: 'numeric', month: 'short' })} au ${formatDay(to, { day: 'numeric', month: 'short', year: 'numeric' })}` : undefined;
  return (
    <View style={{ gap: space.sm, marginBottom: space.lg }}>
      <Segmented label="Période" value={span} options={[{ value: 'day', label: 'Jour' }, { value: 'week', label: 'Semaine' }, { value: 'month', label: 'Mois' }]}
        onChange={(v) => onChange(make(v, now >= from && now <= to ? now : from))} />
      <MonthHead month={from} title={title} onMove={move} />
    </View>
  );
}
