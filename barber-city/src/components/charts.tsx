import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatCompact, formatMoney, niceTicks } from '@/lib/money';
import type { Labelled } from '@/lib/types';
import { color, space } from '@/theme';

import { T } from './Text';

export type Bar = { key: string; label: string; full: string; value: number };

/** One series over time. Tap or hover a column to read it; the line above always says what is shown. */
export function Columns({ bars, currency, height = 168, summary }: { bars: Bar[]; currency: string; height?: number; summary: string }) {
  const [active, setActive] = useState<string | null>(null);
  const top = Math.max(0, ...bars.map((b) => b.value));
  const ticks = niceTicks(top);
  const max = ticks[ticks.length - 1] || 1;
  const chosen = bars.find((b) => b.key === active);
  const every = Math.ceil(bars.length / 7);

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: space.sm, minHeight: 24 }} accessibilityLiveRegion="polite">
        {chosen ? <><T v="strong">{formatMoney(chosen.value, currency)}</T><T c="muted">{chosen.full}</T></> : <T c="muted">{summary}</T>}
      </View>
      <View style={{ flexDirection: 'row', marginTop: space.lg }}>
        <View style={{ height, width: 52 }}>
          {ticks.map((t) => <T key={t} v="small" c="faint" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ position: 'absolute', bottom: (t / max) * height - 9, left: 0 }}>{formatCompact(t, currency)}</T>)}
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ height }}>
            {ticks.map((t) => <View key={t} style={[s.grid, { bottom: (t / max) * height }]} />)}
            <View style={s.columns}>
              {bars.map((b) => (
                <Pressable key={b.key} style={s.slot} onPress={() => setActive(b.key === active ? null : b.key)} onHoverIn={() => setActive(b.key)} onHoverOut={() => setActive(null)}
                  accessibilityRole="button" accessibilityLabel={`${b.full}: ${formatMoney(b.value, currency)}`}>
                  <View style={[s.column, { height: Math.max(b.value > 0 ? 3 : 0, (Math.max(0, b.value) / max) * height), backgroundColor: b.key === active ? color.goldPale : color.chart }]} />
                </Pressable>
              ))}
            </View>
          </View>
          <View style={{ flexDirection: 'row', marginTop: space.sm, height: 20 }}>
            {bars.map((b, i) => (
              <View key={b.key} style={{ flex: 1, alignItems: 'center' }}>
                {i % every === 0 && <View style={{ width: 64 }}><T v="small" c="faint" center numberOfLines={1} maxFontSizeMultiplier={1.1}>{b.label}</T></View>}
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

/** Ranked amounts. Every bar carries its value, so nothing depends on colour. */
export function Ranking({ rows, currency }: { rows: Labelled[]; currency: string }) {
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  if (!rows.length) return <T c="muted">Aucun paiement sur cette période.</T>;
  return (
    <View style={{ gap: space.lg }}>
      {rows.map((r) => (
        <View key={r.label} accessible accessibilityLabel={`${r.label}: ${formatMoney(r.revenue, currency)}`}>
          <View style={{ flexDirection: 'row', gap: space.md, marginBottom: 6 }}><T v="label" style={{ flex: 1 }}>{r.label}</T><T v="label">{formatMoney(r.revenue, currency)}</T></View>
          <View style={{ height: 8, width: `${Math.max(0, r.revenue / max) * 100}%`, minWidth: 3, backgroundColor: color.chart, borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  columns: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  slot: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 1 },
  column: { width: '100%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
