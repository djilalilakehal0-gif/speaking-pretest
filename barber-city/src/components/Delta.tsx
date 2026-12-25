import { ArrowDownRight, ArrowUpRight } from 'lucide-react-native';
import { View } from 'react-native';

import { change } from '@/lib/money';
import { color } from '@/theme';

import { T } from './Text';

/** Change against the previous period: an arrow and words, never colour alone. */
export function Delta({ now, before, versus }: { now: number; before: number; versus: string }) {
  const pct = change(now, before);
  if (pct === null) return <T v="small" c="muted">Nothing to compare yet</T>;
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${up ? 'Up' : 'Down'} ${Math.abs(pct)} percent on ${versus}`}>
      <Icon size={15} color={up ? color.sage : color.burgundyText} />
      <T v="small" c="muted" style={{ flexShrink: 1 }}>{Math.abs(pct)}% on {versus}</T>
    </View>
  );
}
