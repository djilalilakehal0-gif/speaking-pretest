import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { formatDay, monthGrid } from '@/lib/time';
import { color, radius, space } from '@/theme';

import { Press } from './Press';
import { T } from './Text';

export function MonthHead({ month, onMove, title }: { month: string; onMove: (n: number) => void; title?: string }) {
  return (
    <View style={s.head}>
      <Press onPress={() => onMove(-1)} accessibilityLabel="Earlier" style={s.arrow}><ChevronLeft size={22} color={color.white} /></Press>
      <T v="heading" center style={{ flex: 1 }}>{title ?? formatDay(month, { month: 'long', year: 'numeric' })}</T>
      <Press onPress={() => onMove(1)} accessibilityLabel="Later" style={s.arrow}><ChevronRight size={22} color={color.white} /></Press>
    </View>
  );
}

export function MonthGrid({ month, selected, today, min, counts, onPick }: {
  month: string; selected?: string | null; today?: string; min?: string; counts?: Record<string, number>; onPick: (day: string) => void;
}) {
  const cells = monthGrid(month);
  return (
    <View>
      <View style={s.week}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <T key={d} v="small" c="faint" center style={{ flex: 1 }}>{d}</T>)}</View>
      {Array.from({ length: cells.length / 7 }, (_, w) => (
        <View key={w} style={s.week}>
          {cells.slice(w * 7, w * 7 + 7).map((day, i) => {
            if (!day) return <View key={i} style={s.cell} />;
            const on = day === selected;
            const off = !!min && day < min;
            const n = counts?.[day] ?? 0;
            return (
              <Press key={i} disabled={off} onPress={() => onPick(day)} accessibilityState={{ selected: on, disabled: off }}
                accessibilityLabel={`${formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}${counts ? `, ${n} ${n === 1 ? 'booking' : 'bookings'}` : ''}`}
                style={[s.cell, on && s.on, day === today && !on && s.today, off && { opacity: 0.3 }]}>
                <T v="label" c={on ? 'onGold' : 'white'}>{Number(day.slice(8))}</T>
                {counts && <T v="small" c={on ? 'onGold' : 'gold'} style={{ fontSize: 11.5, lineHeight: 14 }} maxFontSizeMultiplier={1.2}>{n || ' '}</T>}
              </Press>
            );
          })}
        </View>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 2, marginBottom: 2, paddingVertical: space.xs / 2 },
  cell: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  on: { backgroundColor: color.gold },
  today: { borderWidth: 1, borderColor: color.goldDeep },
});
