import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar, Empty, Load, Segmented } from '@/components/bits';
import { Button } from '@/components/Button';
import { MonthGrid, MonthHead } from '@/components/MonthGrid';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { STATUSES } from '@/lib/labels';
import { agendaQuery, barbersQuery, hoursQuery, timeOffQuery, useShop, whoIs, type AgendaItem } from '@/lib/api';
import { useSession } from '@/lib/session';
import { addDays, addMonths, dayOf, endOfMonth, formatDay, fromMinutes, startOfMonth, startOfWeek, timeOf, today, toMinutes, weekdayOf } from '@/lib/time';
import { useNow } from '@/lib/use-now';
import { color, MAX_WIDTH_WIDE, radius, space } from '@/theme';

const HOUR = 76;
const GUTTER = 48;

export default function Calendar() {
  const { tz } = useShop();
  const { isAdmin, profile } = useSession();
  const { width } = useWindowDimensions();
  const now = useNow();
  const [day, setDay] = useState(() => today(tz));
  const [view, setView] = useState<'day' | 'month'>('day');
  const range = view === 'day' ? [startOfWeek(day), addDays(startOfWeek(day), 6)] : [startOfMonth(day), endOfMonth(day)];
  const agenda = useQuery(agendaQuery(range[0], range[1], tz));
  const hours = useQuery(hoursQuery);
  const barbers = useQuery(barbersQuery);
  const off = useQuery(timeOffQuery()).data ?? [];

  const counts = useMemo(() => {
    const n: Record<string, number> = {};
    for (const a of agenda.data ?? []) { const d = dayOf(a.starts_at, tz); n[d] = (n[d] ?? 0) + 1; }
    return n;
  }, [agenda.data, tz]);
  const rows = (agenda.data ?? []).filter((a) => dayOf(a.starts_at, tz) === day);
  const team = (barbers.data ?? []).filter((b) => (isAdmin ? b.active || rows.some((a) => a.barber_id === b.id) : b.id === profile?.barber_id));

  // Opening hours, stretched if something was booked outside them.
  const shop = hours.data?.find((h) => h.weekday === weekdayOf(day));
  const minutes = (iso: string) => toMinutes(timeOf(iso, tz));
  const open = Math.floor(Math.min(shop && !shop.closed ? toMinutes(shop.opens) : 9 * 60, ...rows.map((a) => minutes(a.starts_at))) / 60) * 60;
  const close = Math.min(1440, Math.ceil(Math.max(shop && !shop.closed ? toMinutes(shop.closes) : 18 * 60, ...rows.map((a) => minutes(a.starts_at) + length(a))) / 60) * 60);
  const y = (m: number) => ((m - open) / 60) * HOUR;
  const nowMinutes = toMinutes(timeOf(now, tz));
  const showNow = day === dayOf(now, tz) && nowMinutes >= open && nowMinutes <= close;
  const lane = Math.max(132, (Math.min(width, MAX_WIDTH_WIDE) - 40 - GUTTER) / Math.max(1, team.length));
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(day), i));

  return (
    <Screen tabs wide title="Agenda" onRefresh={() => void agenda.refetch()} refreshing={agenda.isRefetching && !agenda.isPlaceholderData && !agenda.isPending}
      action={<Button title="Nouveau" icon={Plus} compact onPress={() => router.push({ pathname: '/manage/new-booking' })} />}>
      <Segmented label="Affichage" value={view} onChange={setView} options={[{ value: 'day', label: 'Jour' }, { value: 'month', label: 'Mois' }]} />
      <View style={{ marginVertical: space.md }}>
        <MonthHead month={day} title={view === 'day' ? formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' }) : undefined}
          onMove={(n) => setDay(view === 'day' ? addDays(day, n * 7) : addMonths(day, n))} />
        {day !== today(tz) && <Button title="Revenir à aujourd’hui" kind="plain" compact onPress={() => setDay(today(tz))} />}
      </View>

      {view === 'month' ? (
        <MonthGrid month={day} today={today(tz)} counts={counts} onPick={(d) => { setDay(d); setView('day'); }} />
      ) : (
        <View style={s.week}>
          {week.map((d) => (
            <Press key={d} onPress={() => setDay(d)} aria-selected={d === day} accessibilityState={{ selected: d === day }} style={[s.weekday, d === day && { backgroundColor: color.gold }]}
              accessibilityLabel={`${formatDay(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${counts[d] ?? 0} rendez-vous`}>
              <T v="small" c={d === day ? 'onGold' : 'muted'} maxFontSizeMultiplier={1.1}>{formatDay(d, { weekday: 'short' })}</T>
              <T v="heading" c={d === day ? 'onGold' : 'white'} maxFontSizeMultiplier={1.1}>{Number(d.slice(8))}</T>
              <View style={[s.mark, { backgroundColor: counts[d] ? (d === day ? color.onGold : color.gold) : 'transparent' }]} />
            </Press>
          ))}
        </View>
      )}

      {view === 'day' && (
        <Load query={agenda}>
          {() => !team.length ? (
            isAdmin ? <Empty title="Aucun barbier pour l’instant" body="Ajoutez votre équipe pour commencer à prendre des rendez-vous." action="Ajouter un barbier" onAction={() => router.push('/manage/team/new')} />
              : <Empty title="Aucun fauteuil associé" body="Demandez au gérant d’associer votre compte à votre fiche barbier." />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
              <View>
                <View style={{ flexDirection: 'row', marginLeft: GUTTER, marginBottom: space.sm }}>
                  {team.map((b) => <View key={b.id} style={[s.person, { width: lane }]}><Avatar name={b.name} photo={b.photo_url} size={30} /><T v="label" numberOfLines={1} style={{ flex: 1 }}>{b.name.split(' ')[0]}</T></View>)}
                </View>
                <View style={{ height: y(close) + 12, width: GUTTER + lane * team.length }}>
                  {Array.from({ length: (close - open) / 60 + 1 }, (_, i) => (
                    <View key={i} style={[s.hour, { top: i * HOUR }]}><T v="small" c="faint" style={s.hourText} maxFontSizeMultiplier={1.1}>{fromMinutes(open + i * 60)}</T><View style={s.rule} /></View>
                  ))}
                  {team.map((b, i) => (
                    <View key={b.id} style={{ position: 'absolute', left: GUTTER + lane * i, width: lane, top: 0, bottom: 12 }}>
                      {free(b.hours.filter((h) => h.weekday === weekdayOf(day)).map((h) => [toMinutes(h.starts), toMinutes(h.ends)]), shop?.closed ? [] : null, open, close).map(([from, to]) => (
                        <View key={from} style={[s.away, { top: y(from), height: y(to) - y(from) }]} />
                      ))}
                      {off.filter((o) => o.barber_id === b.id && dayOf(o.starts_at, tz) <= day && dayOf(o.ends_at, tz) >= day).map((o) => {
                        const from = Math.max(open, dayOf(o.starts_at, tz) < day ? 0 : minutes(o.starts_at));
                        const to = Math.min(close, dayOf(o.ends_at, tz) > day ? 1440 : minutes(o.ends_at));
                        return to > from && <View key={o.id} style={[s.away, { top: y(from), height: y(to) - y(from), padding: 8 }]}><T v="small" c="muted">{o.reason || 'Absence'}</T></View>;
                      })}
                      {rows.filter((a) => a.barber_id === b.id).map((a) => <Block key={a.id} a={a} tz={tz} top={y(minutes(a.starts_at))} height={(length(a) / 60) * HOUR} />)}
                    </View>
                  ))}
                  {showNow && <View pointerEvents="none" style={[s.now, { top: y(nowMinutes) }]}><View style={s.nowDot} /></View>}
                </View>
              </View>
            </ScrollView>
          )}
        </Load>
      )}
    </Screen>
  );
}

const length = (a: { starts_at: string; ends_at: string }) => (+new Date(a.ends_at) - +new Date(a.starts_at)) / 60000;

/** The gaps between shifts, shaded in the lane. `closed` replaces the shifts on closed days. */
function free(shifts: number[][], closed: number[][] | null, open: number, close: number): number[][] {
  const gaps: number[][] = [];
  let at = open;
  for (const [from, to] of [...(closed ?? shifts)].sort((a, b) => a[0] - b[0])) {
    if (from > at) gaps.push([at, Math.min(from, close)]);
    at = Math.max(at, to);
  }
  if (at < close) gaps.push([at, close]);
  return gaps;
}

function Block({ a, tz, top, height }: { a: AgendaItem; tz: string; top: number; height: number }) {
  const kids = a.category === 'children';
  const faded = a.status === 'no_show';
  return (
    <Press onPress={() => router.push(`/manage/booking/${a.id}`)}
      accessibilityLabel={`${timeOf(a.starts_at, tz)}, ${whoIs(a)}, ${a.service_name}, ${STATUSES[a.status].toLowerCase()}`}
      style={[s.block, { top: top + 1, height: height - 3, zIndex: faded ? 0 : 1 }, kids && { backgroundColor: '#1B2E42', borderColor: color.kids }, a.status === 'completed' && { borderColor: color.sage }, faded && { opacity: 0.5, borderColor: color.burgundyText }]}>
      <T v="label" numberOfLines={1} maxFontSizeMultiplier={1.1}>{whoIs(a)}</T>
      {height > 40 && <T v="small" c="muted" numberOfLines={1} maxFontSizeMultiplier={1.1}>{a.status === 'completed' ? 'Terminé. ' : faded ? 'Absent. ' : ''}{a.service_name}</T>}
    </Press>
  );
}

const s = StyleSheet.create({
  week: { flexDirection: 'row', gap: 4, marginBottom: space.lg },
  weekday: { flex: 1, alignItems: 'center', paddingVertical: space.sm, borderRadius: radius.md, backgroundColor: color.surface },
  mark: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: 6 },
  hour: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', height: 1 },
  hourText: { width: GUTTER, marginTop: -9 },
  rule: { flex: 1, height: 1, backgroundColor: color.line },
  away: { position: 'absolute', left: 3, right: 3, backgroundColor: 'rgba(255,255,255,0.045)', borderRadius: 6 },
  block: { position: 'absolute', left: 3, right: 3, backgroundColor: '#2E2719', borderLeftWidth: 3, borderColor: color.gold, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, overflow: 'hidden' },
  now: { position: 'absolute', left: GUTTER - 4, right: 0, height: 2, backgroundColor: '#B5475B', zIndex: 2 },
  nowDot: { position: 'absolute', left: -4, top: -4, width: 10, height: 10, borderRadius: 5, backgroundColor: '#B5475B' },
});
