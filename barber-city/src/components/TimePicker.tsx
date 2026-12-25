import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { daysQuery, slotsQuery, useShop } from '@/lib/api';
import { formatDay, relativeDay, timeOf, toMinutes } from '@/lib/time';
import type { Slot } from '@/lib/types';
import { color, radius, space } from '@/theme';

import { Chip, Empty, Load, Loading, Wrap } from './bits';
import { Press } from './Press';
import { T } from './Text';

const DAY = 64;
const GAP = 8;
const PARTS = [
  { name: 'Matin', until: 12 * 60 },
  { name: 'Après-midi', until: 17 * 60 },
  { name: 'Soir', until: 24 * 60 },
];

/** Days that have room, then the free times on the chosen day. Refreshes live as others book. */
export function TimePicker({ service, barber, appointment, staff, value, onChange }: {
  service?: string; barber?: string; appointment?: string; staff?: boolean; value: string | null; onChange: (startsAt: string | null) => void;
}) {
  const { shop, tz } = useShop();
  const args = { service, barber, appointment, staff };
  const days = useInfiniteQuery(daysQuery(args, tz, shop?.max_advance_days ?? 30));
  const [picked, setDay] = useState<string | null>(null);
  const firstOpen = days.data?.find((d) => d.open_slots > 0)?.day;
  const day = picked ?? firstOpen;
  const slots = useQuery(slotsQuery({ ...args, day }));

  // Keep looking further ahead when everything loaded so far is full.
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = days;
  useEffect(() => {
    if (days.data && !firstOpen && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [days.data, firstOpen, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const times = useMemo(() => [...new Set((slots.data ?? []).map((s: Slot) => s.starts_at))], [slots.data]);
  // Someone else may take the selected time while this screen is open.
  useEffect(() => {
    if (value && slots.data && !times.includes(value)) onChange(null);
  }, [value, slots.data, times, onChange]);

  return (
    <Load query={days}>
      {(list) => !firstOpen ? (
        hasNextPage ? <Loading /> : <Empty title="Complet" body="Aucun créneau libre dans les prochaines semaines. Essayez un autre barbier ou revenez plus tard." />
      ) : (
        <View>
          <FlatList horizontal data={list} keyExtractor={(d) => d.day} showsHorizontalScrollIndicator={false} style={s.strip}
            contentContainerStyle={{ gap: GAP, paddingHorizontal: space.xl - 4 }} onEndReachedThreshold={0.6}
            initialScrollIndex={Math.max(0, list.findIndex((d) => d.day === day))} getItemLayout={(_, i) => ({ length: DAY + GAP, offset: (DAY + GAP) * i, index: i })}
            onEndReached={() => { if (hasNextPage && !isFetchingNextPage) void fetchNextPage(); }}
            renderItem={({ item }) => {
              const on = item.day === day;
              const full = item.open_slots === 0;
              return (
                <Press disabled={full} onPress={() => { setDay(item.day); onChange(null); }} accessibilityState={{ selected: on, disabled: full }}
                  accessibilityLabel={`${formatDay(item.day, { weekday: 'long', day: 'numeric', month: 'long' })}, ${full ? 'aucun créneau libre' : `${item.open_slots} créneau${item.open_slots > 1 ? 'x' : ''} libre${item.open_slots > 1 ? 's' : ''}`}`}
                  style={[s.day, on && s.dayOn, full && { opacity: 0.32 }]}>
                  <T v="small" c={on ? 'onGold' : 'muted'} maxFontSizeMultiplier={1.1}>{formatDay(item.day, { weekday: 'short' })}</T>
                  <T v="section" c={on ? 'onGold' : 'white'} maxFontSizeMultiplier={1.1} style={full && { textDecorationLine: 'line-through' }}>{Number(item.day.slice(8))}</T>
                  <T v="small" c={on ? 'onGold' : 'muted'} maxFontSizeMultiplier={1.1}>{formatDay(item.day, { month: 'short' })}</T>
                </Press>
              );
            }} />
          <T v="section" style={{ marginTop: space.xl }}>{relativeDay(day!, tz)}</T>
          <Load query={slots}>
            {() => times.length === 0 ? (
              <T c="muted" style={{ marginTop: space.sm }}>Le dernier créneau de ce jour vient d’être pris. Choisissez un autre jour.</T>
            ) : PARTS.map((part, i) => {
              const from = i ? PARTS[i - 1].until : 0;
              const inPart = times.filter((t) => { const m = toMinutes(timeOf(t, tz)); return m >= from && m < part.until; });
              return inPart.length > 0 && (
                <View key={part.name} style={{ marginTop: space.lg, gap: space.sm }}>
                  <T v="label" c="muted">{part.name}</T>
                  <Wrap>{inPart.map((t) => <Chip key={t} label={timeOf(t, tz)} on={t === value} onPress={() => onChange(t)} />)}</Wrap>
                </View>
              );
            })}
          </Load>
        </View>
      )}
    </Load>
  );
}
const s = StyleSheet.create({
  strip: { marginHorizontal: -(space.xl - 4), flexGrow: 0 },
  day: { width: DAY, height: 92, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: color.gold, borderColor: color.gold },
});
