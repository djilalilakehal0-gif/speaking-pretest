import fade from '@assets/photos/fade.jpg';
import shopPhoto from '@assets/photos/shop.jpg';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Bell, Clock, MapPin, Phone } from 'lucide-react-native';
import { Linking, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Load, Row, Section } from '@/components/bits';
import { Button } from '@/components/Button';
import { Glass } from '@/components/Glass';
import { Logo, Skyline, Wordmark } from '@/components/Logo';
import { Press } from '@/components/Press';
import { TAB_BAR_SPACE } from '@/components/Screen';
import { T } from '@/components/Text';
import { barbersQuery, hoursQuery, nextSlotQuery, promotionsQuery, servicesQuery, useMyAppointments, useNotifications, useShop } from '@/lib/api';
import { formatWhen, today, weekdayOf } from '@/lib/time';
import { color, MAX_WIDTH, radius, space } from '@/theme';

export default function Home() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { shop, tz } = useShop();
  const barbers = useQuery(barbersQuery);
  const services = useQuery(servicesQuery);
  const offers = useQuery(promotionsQuery);
  const hours = useQuery(hoursQuery);
  const mine = useMyAppointments();
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0;

  const upcoming = mine.data?.filter((a) => a.status === 'confirmed' && new Date(a.ends_at) > new Date()).at(-1);
  const flagship = services.data?.find((v) => v.active && v.category === 'men') ?? services.data?.find((v) => v.active);
  const free = useQuery(nextSlotQuery(upcoming ? undefined : flagship?.id, tz));
  const todayHours = hours.data?.find((h) => h.weekday === weekdayOf(today(tz)));
  const liveOffers = offers.data?.filter((o) => o.active && o.featured) ?? [];
  const team = barbers.data?.filter((b) => b.active) ?? [];

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}>
      <View style={{ height: Math.min(Math.max(height * 0.66, 460), 640) }}>
        <Image source={shopPhoto} style={StyleSheet.absoluteFill} contentFit="cover" priority="high" />
        <LinearGradient colors={['rgba(8,8,8,0.6)', 'rgba(8,8,8,0.1)', 'rgba(8,8,8,0.55)', color.ink]} locations={[0, 0.28, 0.6, 1]} style={StyleSheet.absoluteFill} />
        <View style={[s.column, { flex: 1, paddingTop: insets.top + space.md }]}>
          <View style={s.top}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <View aria-hidden><Logo size={52} /></View>
              <Wordmark />
            </View>
            <Press onPress={() => router.push('/notifications')} accessibilityLabel={unread ? `Notifications, ${unread} non lues` : 'Notifications'}>
              <Glass style={s.bell}><View><Bell size={20} color={color.white} /></View>{unread > 0 && <View style={s.dot} />}</Glass>
            </Press>
          </View>
          <View style={{ flex: 1, justifyContent: 'flex-end', gap: space.xs }}>
            {upcoming ? (
              <>
                <T c="goldPale">Votre prochain rendez-vous</T>
                <T v="hero">{formatWhen(upcoming.starts_at, tz)}</T>
                <T c="white" style={{ marginBottom: space.lg }}>{upcoming.service_name}{upcoming.child_name ? ` pour ${upcoming.child_name}` : ''} avec {upcoming.barber_name}</T>
                <Button title="Voir le rendez-vous" onPress={() => router.push(`/booking/${upcoming.id}`)} />
              </>
            ) : (
              <>
                <T c="goldPale">{free.data ? 'Prochain fauteuil libre' : 'Barber City'}</T>
                <T v="hero">{free.data ? formatWhen(free.data.starts_at, tz) : 'Prenez place'}</T>
                <T style={{ marginBottom: space.lg }}>{free.data && flagship ? `${flagship.name}, avec le premier barbier libre.` : 'Choisissez une prestation et voyez tous les créneaux libres.'}</T>
                <Button title={free.data ? 'Prendre ce créneau' : 'Réserver une coupe'} onPress={() => (free.data && flagship
                  ? router.push({ pathname: '/book/review', params: { service: flagship.id, at: free.data.starts_at } })
                  : router.push('/services'))} />
              </>
            )}
          </View>
        </View>
      </View>

      <View style={s.column}>
        <View style={s.doors}>
          <Press style={s.door} onPress={() => router.push({ pathname: '/services', params: { category: 'men' } })} accessibilityLabel="Coupes homme">
            <Image source={fade} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient colors={['rgba(8,8,8,0)', 'rgba(8,8,8,0.9)']} style={StyleSheet.absoluteFill} />
            <T v="section">Hommes</T>
            <T v="small" c="muted">Coupes, dégradés et rasages</T>
          </Press>
          <Press style={[s.door, { backgroundColor: '#12202E' }]} onPress={() => router.push({ pathname: '/services', params: { category: 'children' } })} accessibilityLabel="Coupes enfant">
            <View style={{ position: 'absolute', top: space.lg, left: 0, right: 0, alignItems: 'center' }}><Skyline height={104} scheme="kids" /></View>
            <T v="section">Enfants</T>
            <T v="small" style={{ color: color.kids }}>Des coupes en douceur, réservées par vous</T>
          </Press>
        </View>

        {liveOffers.length > 0 && (
          <Section title="Offres">
            <View style={{ gap: space.md }}>
              {liveOffers.map((o) => (
                <Press key={o.id} style={s.offer} accessibilityLabel={`${o.title}. ${o.description} Code ${o.code}`}
                  onPress={() => router.push({ pathname: '/services', params: { category: o.category ?? 'men', promo: o.code } })}>
                  <View style={{ flex: 1 }}><T v="heading">{o.title}</T><T v="small" c="muted">{o.description}</T></View>
                  <View style={[s.code, o.category === 'children' && { borderColor: color.kids }]}><T v="label" c={o.category === 'children' ? 'kids' : 'gold'}>{o.code}</T></View>
                </Press>
              ))}
            </View>
          </Section>
        )}

        <Section title="Les barbiers">
          <Load query={barbers}>
            {() => (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: space.lg }}>
                {team.map((b) => (
                  <Press key={b.id} style={{ width: 132 }} onPress={() => router.push(`/barber/${b.id}`)} accessibilityLabel={`${b.name}, ${b.title}`}>
                    <Avatar name={b.name} photo={b.photo_url} size={132} shape="arch" />
                    <T v="strong" style={{ marginTop: space.sm }} numberOfLines={1}>{b.name}</T>
                    <T v="small" c="muted" numberOfLines={2}>{b.title}</T>
                  </Press>
                ))}
              </ScrollView>
            )}
          </Load>
        </Section>

        <Section title="Le salon">
          <Row icon={Clock} title={todayHours ? (todayHours.closed ? 'Fermé aujourd’hui' : `Ouvert aujourd’hui de ${todayHours.opens.slice(0, 5)} à ${todayHours.closes.slice(0, 5)}`) : 'Horaires d’ouverture'}
            sub="Voir toute la semaine" onPress={() => router.push('/hours')} />
          {shop?.address && <Row icon={MapPin} title={shop.address} sub="Ouvrir la carte" onPress={() => void Linking.openURL(Platform.select({
            ios: `https://maps.apple.com/?q=${encodeURIComponent(shop.address!)}`, default: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address!)}`,
          })!)} />}
          {shop?.phone && <Row icon={Phone} title={shop.phone} sub="Appeler le salon" onPress={() => void Linking.openURL(`tel:${shop.phone!.replace(/[^+\d]/g, '')}`)} />}
        </Section>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bell: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 11, right: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: color.gold },
  doors: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  door: { flex: 1, height: 218, borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', padding: space.lg, backgroundColor: color.surface },
  offer: { flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: color.surface, borderRadius: radius.md, padding: space.lg },
  code: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.gold, borderRadius: radius.sm, paddingHorizontal: space.md, paddingVertical: 6 },
});
