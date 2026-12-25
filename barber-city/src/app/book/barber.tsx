import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Zap } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Avatar, Empty, Load } from '@/components/bits';
import { BookingHeader } from '@/components/BookingHeader';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { barbersQuery, servicesQuery } from '@/lib/api';
import { color, radius, space } from '@/theme';

export default function ChooseBarber() {
  const params = useLocalSearchParams<{ service: string; promo?: string }>();
  const barbers = useQuery(barbersQuery);
  const service = useQuery(servicesQuery).data?.find((v) => v.id === params.service);
  const go = (barber?: string) => router.push({ pathname: '/book/time', params: { ...params, barber } });
  return (
    <Screen>
      <BookingHeader step={1} title="Avec qui ?" sub={service?.name} category={service?.category} />
      <Load query={barbers}>
        {(all) => {
          const list = all.filter((b) => b.active && b.serviceIds.includes(params.service));
          if (!list.length) return <Empty title="Personne ne propose cette prestation en ce moment" body="Choisissez une autre prestation et nous vous trouverons un barbier." action="Voir les prestations" onAction={() => router.dismissTo('/services')} />;
          return (
            <View style={{ gap: space.md }}>
              {list.length > 1 && (
                <Press onPress={() => go()} style={s.card} accessibilityLabel="Premier barbier libre. Le plus de créneaux.">
                  <View style={s.any}><Zap size={26} color={color.gold} /></View>
                  <View style={{ flex: 1 }}><T v="heading">Premier barbier libre</T><T v="label" c="muted">Le plus de créneaux</T></View>
                  <ChevronRight size={20} color={color.faint} />
                </Press>
              )}
              {list.map((b) => (
                <Press key={b.id} onPress={() => go(b.id)} style={s.card} accessibilityLabel={`${b.name}, ${b.title}. ${b.bio}`}>
                  <Avatar name={b.name} photo={b.photo_url} size={68} shape="arch" />
                  <View style={{ flex: 1 }}><T v="heading">{b.name}</T><T v="label" c="gold">{b.title}</T><T v="small" c="muted">{b.bio}</T></View>
                  <ChevronRight size={20} color={color.faint} />
                </Press>
              ))}
            </View>
          );
        }}
      </Load>
    </Screen>
  );
}
const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: color.surface, borderRadius: radius.md, padding: space.lg },
  any: { width: 68, height: 68, borderRadius: 34, borderWidth: 1, borderColor: color.goldDeep, alignItems: 'center', justifyContent: 'center' },
});
