import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Empty, Load, Segmented } from '@/components/bits';
import { Skyline } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { ServiceLine } from '@/components/ServiceLine';
import { T } from '@/components/Text';
import { servicesQuery } from '@/lib/api';
import type { Category } from '@/lib/types';
import { radius, space } from '@/theme';

export default function Services() {
  const params = useLocalSearchParams<{ category?: Category; promo?: string }>();
  const category: Category = params.category === 'children' ? 'children' : 'men';
  const services = useQuery(servicesQuery);
  return (
    <Screen tabs title="Prestations" onRefresh={() => void services.refetch()} refreshing={services.isRefetching}>
      <Segmented label="Pour qui" value={category} onChange={(c) => router.setParams({ category: c })}
        options={[{ value: 'men', label: 'Hommes' }, { value: 'children', label: 'Enfants' }]} />
      {params.promo && <T v="label" c="gold" style={{ marginTop: space.lg }}>Code {params.promo} sera appliqué à la réservation.</T>}
      <Animated.View key={category} entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)} style={{ marginTop: space.lg }}>
        {category === 'children' && (
          <View style={s.kids}>
            <View style={{ flex: 1, gap: space.xs }}>
              <T v="section">Tout en douceur</T>
              <T style={{ color: '#C5D9EC' }}>Vous réservez, vous restez, et nous suivons le rythme de votre enfant. Signalez-nous dans la note tout ce qui le gêne.</T>
            </View>
            <Skyline height={96} scheme="kids" turning />
          </View>
        )}
        <Load query={services}>
          {(all) => {
            const list = all.filter((v) => v.active && v.category === category);
            return list.length ? list.map((v) => (
              <ServiceLine key={v.id} service={v} onPress={() => router.push({ pathname: '/book/barber', params: { service: v.id, promo: params.promo } })} />
            )) : <Empty title="Rien dans cette liste pour l’instant" body="Regardez l’autre liste ou demandez au salon." />;
          }}
        </Load>
      </Animated.View>
    </Screen>
  );
}
const s = StyleSheet.create({ kids: { flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: '#12202E', borderRadius: radius.lg, padding: 20, marginBottom: space.sm } });
