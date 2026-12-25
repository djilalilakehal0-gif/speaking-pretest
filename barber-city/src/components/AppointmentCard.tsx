import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { STATUSES } from '@/lib/labels';
import { useShop } from '@/lib/api';
import { formatMoney } from '@/lib/money';
import { dayOf, formatDay, relativeDay, timeOf } from '@/lib/time';
import type { Appointment } from '@/lib/types';
import { color, radius, space } from '@/theme';

import { StatusTag } from './bits';
import { Press } from './Press';
import { T } from './Text';

/** A booking as a ticket: the day on the stub, the details beside it. */
export function AppointmentCard({ a }: { a: Appointment }) {
  const { tz, currency } = useShop();
  const day = dayOf(a.starts_at, tz);
  const kids = a.category === 'children';
  return (
    <Press onPress={() => router.push(`/booking/${a.id}`)} style={s.card}
      accessibilityLabel={`${a.service_name}${a.child_name ? ` pour ${a.child_name}` : ''} avec ${a.barber_name}, ${relativeDay(day, tz)} à ${timeOf(a.starts_at, tz)}, ${STATUSES[a.status].toLowerCase()}`}>
      <View style={s.stub}>
        <T v="small" c="muted" maxFontSizeMultiplier={1.1}>{formatDay(day, { weekday: 'short' })}</T>
        <T v="title" maxFontSizeMultiplier={1.1}>{Number(day.slice(8))}</T>
        <T v="small" c="muted" maxFontSizeMultiplier={1.1}>{formatDay(day, { month: 'short' })}</T>
      </View>
      <View style={[s.tear, kids && { borderColor: color.kids }]} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="heading">{a.service_name}</T>
        <T v="label" c="muted">{timeOf(a.starts_at, tz)} avec {a.barber_name}</T>
        {a.child_name && <T v="label" c="kids">Pour {a.child_name}</T>}
        <View style={s.foot}><StatusTag status={a.status} /><T v="label">{formatMoney(a.total_cents, currency)}</T></View>
      </View>
    </Press>
  );
}
const s = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: color.surface, borderRadius: radius.md, padding: space.lg, gap: space.lg, marginBottom: space.md },
  stub: { width: 48, alignItems: 'center', justifyContent: 'center' },
  tear: { borderLeftWidth: 1, borderStyle: 'dashed', borderColor: color.goldDeep, marginVertical: -4 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm },
});
