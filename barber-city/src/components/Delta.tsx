import { ArrowDownRight, ArrowUpRight } from 'lucide-react-native';
import { View } from 'react-native';

import { change } from '@/lib/money';
import { color } from '@/theme';

import { T } from './Text';

/** Change against the previous period: an arrow and words, never colour alone. */
export function Delta({ now, before, versus }: { now: number; before: number; versus: string }) {
  const pct = change(now, before);
  if (pct === null) return <T v="small" c="muted">Pas encore de comparaison</T>;
  const up = pct >= 0;
  const words = `${Math.abs(pct)} % de ${up ? 'plus' : 'moins'} que ${versus}`;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessible accessibilityLabel={words}>
      <View style={{ flexShrink: 0 }}><Icon size={15} color={up ? color.sage : color.burgundyText} /></View>
      <T v="small" c="muted" style={{ flexShrink: 1 }}>{words}</T>
    </View>
  );
}
