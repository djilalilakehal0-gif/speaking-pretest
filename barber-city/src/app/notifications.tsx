import { router } from 'expo-router';
import { BellRing, CalendarCheck2, CalendarClock, CalendarX2, Tag, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Empty, Load } from '@/components/bits';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { useMarkRead, useNotifications, useShop } from '@/lib/api';
import { isShopApp } from '@/lib/env';
import { useSession } from '@/lib/session';
import { formatWhen } from '@/lib/time';
import { color, space } from '@/theme';

const ICONS: Record<string, LucideIcon> = { booked: CalendarCheck2, rescheduled: CalendarClock, cancelled: CalendarX2, reminder: BellRing, offer: Tag };

export default function Notifications() {
  const { session } = useSession();
  const { tz } = useShop();
  const list = useNotifications();
  const { mutate } = useMarkRead();
  // What was unread on arrival keeps its marker until the screen is left.
  const fresh = useRef(new Set<string>());
  useEffect(() => {
    const ids = list.data?.filter((n) => !n.read_at && !fresh.current.has(n.id)).map((n) => n.id) ?? [];
    if (!ids.length) return;
    ids.forEach((id) => fresh.current.add(id));
    mutate(ids);
  }, [list.data, mutate]);

  if (!session) {
    return <Screen back title="Notifications"><Empty title="Rien à signaler pour l’instant" body="Connectez-vous pour recevoir confirmations et rappels." action="Se connecter" onAction={() => router.push('/sign-in')} /></Screen>;
  }
  return (
    <Screen back title="Notifications" onRefresh={() => void list.refetch()} refreshing={list.isRefetching}>
      <Load query={list}>
        {(rows) => rows.length === 0 ? <Empty title="Tout est calme" body="Vos confirmations et rappels s’afficheront ici." /> : rows.map((n) => {
          const Icon = ICONS[n.kind] ?? BellRing;
          const unread = !n.read_at || fresh.current.has(n.id);
          const open = n.appointment_id ? () => router.push(isShopApp ? `/manage/booking/${n.appointment_id}` : `/booking/${n.appointment_id}`) : n.kind === 'offer' && !isShopApp ? () => router.push('/services') : undefined;
          return (
            <Press key={n.id} disabled={!open} onPress={open} style={s.row} accessibilityLabel={`${unread ? 'Nouveau. ' : ''}${n.title}. ${n.body}`}>
              <Icon size={20} color={unread ? color.gold : color.faint} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}><T v="strong">{n.title}</T><T v="label" c="muted">{n.body}</T><T v="small" c="faint" style={{ marginTop: 4 }}>{formatWhen(n.created_at, tz)}</T></View>
              {unread && <View style={s.dot} />}
            </Press>
          );
        })}
      </Load>
    </Screen>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.lg, paddingVertical: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.line },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.gold, marginTop: 8 },
});
