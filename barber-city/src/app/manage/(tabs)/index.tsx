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
        <Press onPress={() => router.push('/notifications')} accessibilityLabel={unread ? 'Notifications, new' : 'Notifications'} style={s.bell}>
          <Bell size={22} color={color.white} />{unread && <View style={s.dot} />}
        </Press>
      }>
      <Load query={stats}>
        {(d) => (
          <View style={wide && { flexDirection: 'row', gap: space.xxl }}>
            <View style={{ flex: 1 }}>
              <T c="muted">Taken today</T>
              <T v="hero" c="gold" style={{ fontSize: 60, lineHeight: 68 }} maxFontSizeMultiplier={1.1}>{money(d.today)}</T>
              <Delta now={d.today} before={d.today_before} versus={`last ${formatDay(day, { weekday: 'long' })} by now`} />
              <View style={s.pair}>
                <View style={s.half}><T v="small" c="muted">This week</T><T v="title">{money(d.week)}</T><Delta now={d.week} before={d.week_before} versus="last week by now" /></View>
                <View style={s.half}><T v="small" c="muted">This month</T><T v="title">{money(d.month)}</T><Delta now={d.month} before={d.month_before} versus="last month by now" /></View>
              </View>
              <View style={s.pair}>
                <View style={s.half}><T v="small" c="muted">Customers</T><T v="title">{d.customers}</T><T v="small" c="muted">{d.customers_new} new this month</T></View>
                <View style={s.half}><T v="small" c="muted">Appointments</T><T v="title">{d.appointments}</T><T v="small" c="muted">{d.appointments_upcoming} still to come</T></View>
              </View>
              {d.unpaid > 0 && <Button title={`${money(d.unpaid)} still to collect`} kind="outline" compact onPress={() => router.push({ pathname: '/manage/payments', params: { tab: 'owed' } })} style={{ marginTop: space.xl }} />}
            </View>
            <Panel style={{ flex: wide ? 1 : undefined, marginTop: wide ? 0 : space.xxl, alignSelf: wide ? 'flex-start' : undefined }}>
              <T v="section" style={{ marginBottom: space.xs }}>Last 7 days</T>
              <Columns currency={currency} summary={`${money(d.daily.reduce((n, x) => n + x.revenue, 0))} in total`}
                bars={d.daily.map((x) => ({ key: x.day, value: x.revenue, label: formatDay(x.day, { weekday: 'short' }), full: formatDay(x.day, { weekday: 'long', day: 'numeric', month: 'short' }) }))} />
            </Panel>
          </View>
        )}
      </Load>
      <Section title="In the chair today" action={<Button title="New booking" icon={Plus} compact kind="outline" onPress={() => router.push('/manage/new-booking')} />}>
        <Load query={agenda}>
          {(rows) => rows.length ? rows.map((a) => <AgendaRow key={a.id} a={a} />) : <T c="muted">No appointments today. New bookings appear here as they come in.</T>}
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
