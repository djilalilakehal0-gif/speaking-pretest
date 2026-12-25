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
import { capitalize, addMonths, formatDay, today } from '@/lib/time';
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
    day: `le ${formatDay(period.from, { weekday: 'long' })} précédent`, week: 'la semaine précédente', month: formatDay(addMonths(period.from, -1), { month: 'long' }),
  }[period.span] + (running ? ' à ce stade' : '');

  const download = async (r: Report) => {
    const amount = (n: number) => n / 100;
    try {
      await shareCsv(`barber-city-${period.from}-au-${period.to}.csv`, toCsv([
        ['Jour', `Chiffre d’affaires (${currency})`, 'Rendez-vous'], ...r.daily.map((d) => [d.day, amount(d.revenue), d.appointments]), [],
        ['Barbier', `Chiffre d’affaires (${currency})`], ...r.by_barber.map((x) => [x.label, amount(x.revenue)]), [],
        ['Prestation', `Chiffre d’affaires (${currency})`], ...r.by_service.map((x) => [x.label, amount(x.revenue)]), [],
        ['Payé par', `Chiffre d’affaires (${currency})`], ...named(r.by_method, METHODS).map((x) => [x.label, amount(x.revenue)]),
      ]));
    } catch (e) { toast(errorText(e)); }
  };

  return (
    <Screen tabs wide title="Rapports" onRefresh={() => void report.refetch()} refreshing={report.isRefetching && !report.isPlaceholderData}
      action={report.data && <Button title="Exporter" icon={Download} kind="outline" compact onPress={() => void download(report.data!)} />}>
      <PeriodPicker value={period} onChange={setPeriod} tz={tz} />
      <Load query={report}>
        {(r) => {
          const finished = r.completed + r.no_show;
          return (
            <View style={{ opacity: report.isPlaceholderData ? 0.5 : 1 }}>
              <T c="muted">Chiffre d’affaires</T>
              <T v="hero" c="gold" style={{ fontSize: 56, lineHeight: 64 }} maxFontSizeMultiplier={1.1}>{money(r.revenue)}</T>
              <Delta now={r.revenue} before={r.revenue_before} versus={before} />

              {period.span !== 'day' && (
                <Panel style={{ marginTop: space.xl }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <T v="section" style={{ flex: 1 }}>Chiffre d’affaires par jour</T>
                    <Button title={table ? 'Voir le graphique' : 'Voir le tableau'} kind="plain" compact onPress={() => setTable(!table)} />
                  </View>
                  {table ? r.daily.map((d) => <Row key={d.day} title={capitalize(formatDay(d.day))} sub={`${d.appointments} rendez-vous`} right={money(d.revenue)} />) : (
                    <Columns currency={currency} summary={`Jours avec recettes : ${r.daily.filter((d) => d.revenue > 0).length}`}
                      bars={r.daily.map((d) => ({ key: d.day, value: d.revenue, label: period.span === 'week' ? formatDay(d.day, { weekday: 'short' }) : String(Number(d.day.slice(8))), full: `${formatDay(d.day)}, ${d.appointments} rendez-vous` }))} />
                  )}
                </Panel>
              )}

              <View style={s.facts}>
                <Fact label="Panier moyen" value={money(r.average_ticket)} />
                <Fact label="Terminés" value={String(r.completed)} />
                <Fact label="Annulés" value={String(r.cancelled)} />
                <Fact label="Absences" value={String(r.no_show)} note={finished ? `${Math.round((r.no_show / finished) * 100)} % des visites` : undefined} />
                <Fact label="Nouveaux clients" value={String(r.new_customers)} />
                <Fact label="Réductions accordées" value={money(r.discounts)} />
                <Fact label="Remboursé" value={money(r.refunds)} />
                <Fact label="Encore à venir" value={String(r.confirmed)} />
              </View>

              <View style={wide && s.columns}>
                <Section title="Par barbier" style={wide && s.half}><Ranking rows={r.by_barber} currency={currency} /></Section>
                <Section title="Par prestation" style={wide && s.half}><Ranking rows={r.by_service} currency={currency} /></Section>
                <Section title="Par paiement" style={wide && s.half}><Ranking rows={named<PaymentMethod>(r.by_method, METHODS)} currency={currency} /></Section>
                <Section title="Hommes et enfants" style={wide && s.half}><Ranking rows={named<Category>(r.by_category, CATEGORIES)} currency={currency} /></Section>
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
