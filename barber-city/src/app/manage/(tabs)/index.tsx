import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Bell, Plus } from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AgendaRow } from '@/components/AgendaRow';
import { Load, Panel, Section } from '@/components/bits';
import { Button } from '@/components/Button';
import { Columns } from '@/components/charts';
import { Delta } from '@/components/Delta';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { agendaQuery, dashboardQuery, useNotifications, useShop } from '@/lib/api';
import { formatMoney } from '@/lib/money';
import { formatDay, today } from '@/lib/time';
import { color, space } from '@/theme';

export default function Dashboard() {
  const { tz, currency } = useShop();
  const wide = useWindowDimensions().width >= 760;
  const day = today(tz);
  const stats = useQuery(dashboardQuery);
  const agenda = useQuery(agendaQuery(day, day, tz));
  const unread = useNotifications().data?.some((n) => !n.read_at);
  const money = (n: number) => formatMoney(n, currency);

  return (
    <Screen tabs wide title={formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}
      onRefresh={() => { void stats.refetch(); void agenda.refetch(); }} refreshing={stats.isRefetching && !stats.isPending}
      action={
        <Press onPress={() => router.push('/notifications')} accessibilityLabel={unread ? 'Notifications, nouvelles' : 'Notifications'} style={s.bell}>
          <Bell size={22} color={color.white} />{unread && <View style={s.dot} />}
        </Press>
      }>
      <Load query={stats}>
        {(d) => (
          <View style={wide && { flexDirection: 'row', gap: space.xxl }}>
            <View style={{ flex: 1 }}>
              <T c="muted">Encaissé aujourd’hui</T>
              <T v="hero" c="gold" style={{ fontSize: 60, lineHeight: 68 }} maxFontSizeMultiplier={1.1}>{money(d.today)}</T>
              <Delta now={d.today} before={d.today_before} versus={`${formatDay(day, { weekday: 'long' })} dernier à ce stade`} />
              <View style={s.pair}>
                <View style={s.half}><T v="small" c="muted">Cette semaine</T><T v="title">{money(d.week)}</T><Delta now={d.week} before={d.week_before} versus="la semaine dernière à ce stade" /></View>
                <View style={s.half}><T v="small" c="muted">Ce mois-ci</T><T v="title">{money(d.month)}</T><Delta now={d.month} before={d.month_before} versus="le mois dernier à ce stade" /></View>
              </View>
              <View style={s.pair}>
                <View style={s.half}><T v="small" c="muted">Clients</T><T v="title">{d.customers}</T><T v="small" c="muted">{d.customers_new} nouveaux ce mois-ci</T></View>
                <View style={s.half}><T v="small" c="muted">Rendez-vous</T><T v="title">{d.appointments}</T><T v="small" c="muted">{d.appointments_upcoming} à venir</T></View>
              </View>
              {d.unpaid > 0 && <Button title={`${money(d.unpaid)} à encaisser`} kind="outline" compact onPress={() => router.push({ pathname: '/manage/payments', params: { tab: 'owed' } })} style={{ marginTop: space.xl }} />}
            </View>
            <Panel style={{ flex: wide ? 1 : undefined, marginTop: wide ? 0 : space.xxl, alignSelf: wide ? 'flex-start' : undefined }}>
              <T v="section" style={{ marginBottom: space.xs }}>7 derniers jours</T>
              <Columns currency={currency} summary={`${money(d.daily.reduce((n, x) => n + x.revenue, 0))} au total`}
                bars={d.daily.map((x) => ({ key: x.day, value: x.revenue, label: formatDay(x.day, { weekday: 'short' }), full: formatDay(x.day, { weekday: 'long', day: 'numeric', month: 'short' }) }))} />
            </Panel>
          </View>
        )}
      </Load>
      <Section title="Au fauteuil aujourd’hui" action={<Button title="Nouveau rendez-vous" icon={Plus} compact kind="outline" onPress={() => router.push('/manage/new-booking')} />}>
        <Load query={agenda}>
          {(rows) => rows.length ? rows.map((a) => <AgendaRow key={a.id} a={a} />) : <T c="muted">Aucun rendez-vous aujourd’hui. Les nouveaux apparaissent ici dès leur réservation.</T>}
        </Load>
      </Section>
    </Screen>
  );
}
const s = StyleSheet.create({
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: color.gold },
  pair: { flexDirection: 'row', gap: space.xl, marginTop: space.xl, paddingTop: space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderColor: color.line },
  half: { flex: 1, gap: 2 },
});
