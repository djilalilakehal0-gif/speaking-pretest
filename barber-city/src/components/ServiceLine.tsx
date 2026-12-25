import { StyleSheet, View } from 'react-native';

import { useShop } from '@/lib/api';
import { formatMoney } from '@/lib/money';
import { formatDuration } from '@/lib/time';
import type { Service } from '@/lib/types';
import { color, space } from '@/theme';

import { Press } from './Press';
import { T } from './Text';

/** One line of the price list, set like a printed menu. */
export function ServiceLine({ service, onPress }: { service: Service; onPress: () => void }) {
  const { currency } = useShop();
  const price = formatMoney(service.price_cents, currency);
  return (
    <Press onPress={onPress} style={s.line} accessibilityLabel={`${service.name}, ${price}, ${formatDuration(service.duration_minutes)}. ${service.description}`}>
      <View style={s.top}>
        <T v="section" style={{ flexShrink: 1 }}>{service.name}</T>
        <View style={s.leader} />
        <T v="section" c="gold">{price}</T>
      </View>
      <T c="muted" style={{ paddingRight: space.huge }}>{service.description}</T>
      <T v="label" c="faint">{formatDuration(service.duration_minutes)}</T>
    </Press>
  );
}
const s = StyleSheet.create({
  line: { paddingVertical: space.lg, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  leader: { flex: 1, minWidth: 16, borderBottomWidth: 1, borderStyle: 'dotted', borderColor: color.faint, marginBottom: 8 },
});
