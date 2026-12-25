import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Load, Panel, Row, Section } from '@/components/bits';
import { Button } from '@/components/Button';
import { Columns, Ranking } from '@/components/charts';
import { Delta } from '@/components/Delta';
import { useToast } from '@/components/feedback';
import { PeriodPicker, usePeriod } from '@/components/PeriodPicker';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { reportQuery, useShop } from '@/lib/api';
import { toCsv } from '@/lib/csv';
import { errorText } from '@/lib/errors';
import { CATEGORIES, METHODS } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { shareCsv } from '@/lib/share-file';
import { addMonths, formatDay, today } from '@/lib/time';
import type { Category, PaymentMethod, Report } from '@/lib/types';
import { color, space } from '@/theme';

const named = <K extends string>(rows: Report['by_method'], names: Record<K, string>) => rows.map((r) => ({ ...r, label: names[r.label as K] ?? r.label }));

export default function Reports() {
  const { tz, currency } = useShop();
  const wide = useWindowDimensions().width >= 760;
  const toast = useToast();
  const [period, setPeriod] = usePeriod(tz);
  const [table, setTable] = useState(false);
  const report = useQuery(reportQuery(period.from, period.to));
  const money = (n: number) => formatMoney(n, currency);
  const now = today(tz);
  const running = now >= period.from && now <= period.to;
  const before = {
    day: `the ${formatDay(period.from, { weekday: 'long' })} before`, week: 'the week before', month: formatDay(addMonths(period.from, -1), { month: 'long' }),
  }[period.span] + (running ? ' by this point' : '');

  const download = async (r: Report) => {
    const amount = (n: number) => n / 100;
    try {
      await shareCsv(`barber-city-${period.from}-to-${period.to}.csv`, toCsv([
        ['Day', `Revenue (${currency})`, 'Appointments'], ...r.daily.map((d) => [d.day, amount(d.revenue), d.appointments]), [],
        ['Barber', `Revenue (${currency})`], ...r.by_barber.map((x) => [x.label, amount(x.revenue)]), [],
        ['Service', `Revenue (${currency})`], ...r.by_service.map((x) => [x.label, amount(x.revenue)]), [],
        ['Paid by', `Revenue (${currency})`], ...named(r.by_method, METHODS).map((x) => [x.label, amount(x.revenue)]),
      ]));
    } catch (e) { toast(errorText(e)); }
  };

  return (
    <Screen tabs wide title="Reports" onRefresh={() => void report.refetch()} refreshing={report.isRefetching && !report.isPlaceholderData}
      action={report.data && <Button title="Export" icon={Download} kind="outline" compact onPress={() => void download(report.data!)} />}>
      <PeriodPicker value={period} onChange={setPeriod} tz={tz} />
      <Load query={report}>
        {(r) => {
          const finished = r.completed + r.no_show;
          return (
            <View style={{ opacity: report.isPlaceholderData ? 0.5 : 1 }}>
              <T c="muted">Revenue</T>
              <T v="hero" c="gold" style={{ fontSize: 56, lineHeight: 64 }} maxFontSizeMultiplier={1.1}>{money(r.revenue)}</T>
              <Delta now={r.revenue} before={r.revenue_before} versus={before} />

              {period.span !== 'day' && (
                <Panel style={{ marginTop: space.xl }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <T v="section" style={{ flex: 1 }}>Revenue by day</T>
                    <Button title={table ? 'Show chart' : 'Show table'} kind="plain" compact onPress={() => setTable(!table)} />
                  </View>
                  {table ? r.daily.map((d) => <Row key={d.day} title={formatDay(d.day)} sub={`${d.appointments} ${d.appointments === 1 ? 'appointment' : 'appointments'}`} right={money(d.revenue)} />) : (
                    <Columns currency={currency} summary={`${r.daily.filter((d) => d.revenue > 0).length} days with takings`}
                      bars={r.daily.map((d) => ({ key: d.day, value: d.revenue, label: period.span === 'week' ? formatDay(d.day, { weekday: 'short' }) : String(Number(d.day.slice(8))), full: `${formatDay(d.day)}, ${d.appointments} booked` }))} />
                  )}
                </Panel>
              )}

              <View style={s.facts}>
                <Fact label="Average visit" value={money(r.average_ticket)} />
                <Fact label="Completed" value={String(r.completed)} />
                <Fact label="Cancelled" value={String(r.cancelled)} />
                <Fact label="No-shows" value={String(r.no_show)} note={finished ? `${Math.round((r.no_show / finished) * 100)}% of visits` : undefined} />
                <Fact label="New customers" value={String(r.new_customers)} />
                <Fact label="Discounts given" value={money(r.discounts)} />
                <Fact label="Refunded" value={money(r.refunds)} />
                <Fact label="Still booked" value={String(r.confirmed)} />
              </View>

              <View style={wide && s.columns}>
                <Section title="By barber" style={wide && s.half}><Ranking rows={r.by_barber} currency={currency} /></Section>
                <Section title="By service" style={wide && s.half}><Ranking rows={r.by_service} currency={currency} /></Section>
                <Section title="By payment" style={wide && s.half}><Ranking rows={named<PaymentMethod>(r.by_method, METHODS)} currency={currency} /></Section>
                <Section title="Men and children" style={wide && s.half}><Ranking rows={named<Category>(r.by_category, CATEGORIES)} currency={currency} /></Section>
              </View>
            </View>
          );
        }}
      </Load>
    </Screen>
  );
}
function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return <View style={s.fact}><T v="small" c="muted">{label}</T><T v="title">{value}</T>{note && <T v="small" c="muted">{note}</T>}</View>;
}
const s = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.lg },
  fact: { flexBasis: '50%', flexGrow: 1, minWidth: 150, maxWidth: '50%', paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.line },
  columns: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  half: { width: '47%' },
});
