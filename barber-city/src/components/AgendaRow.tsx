import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { STATUSES } from '@/lib/labels';
import { useShop, whoIs, type AgendaItem } from '@/lib/api';
import { formatMoney } from '@/lib/money';
import { timeOf } from '@/lib/time';
import { color, space } from '@/theme';

import { StatusTag } from './bits';
import { Press } from './Press';
import { T } from './Text';

export function AgendaRow({ a, owed }: { a: AgendaItem; owed?: boolean }) {
  const { tz, currency } = useShop();
  return (
    <Press onPress={() => router.push(`/manage/booking/${a.id}`)} style={s.row}
      accessibilityLabel={`${timeOf(a.starts_at, tz)}, ${whoIs(a)}, ${a.service_name} avec ${a.barber_name}, ${STATUSES[a.status].toLowerCase()}`}>
      <T v="section" c="gold" style={{ width: 62 }} maxFontSizeMultiplier={1.1}>{timeOf(a.starts_at, tz)}</T>
      <View style={{ flex: 1 }}><T v="strong" numberOfLines={1}>{whoIs(a)}</T><T v="small" c="muted" numberOfLines={1}>{a.service_name} avec {a.barber_name}</T></View>
      {owed ? <T v="strong">{formatMoney(a.total_cents - a.paid_cents, currency)}</T> : <StatusTag status={a.status} />}
    </Press>
  );
}
const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.line } });
