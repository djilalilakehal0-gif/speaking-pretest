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
    <Screen tabs title="Services" onRefresh={() => void services.refetch()} refreshing={services.isRefetching}>
      <Segmented label="Who is it for" value={category} onChange={(c) => router.setParams({ category: c })}
        options={[{ value: 'men', label: 'Men' }, { value: 'children', label: 'Children' }]} />
      {params.promo && <T v="label" c="gold" style={{ marginTop: space.lg }}>Code {params.promo} is added when you book.</T>}
      <Animated.View key={category} entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)} style={{ marginTop: space.lg }}>
        {category === 'children' && (
          <View style={s.kids}>
            <View style={{ flex: 1, gap: space.xs }}>
              <T v="section">No rush, no fuss</T>
              <T style={{ color: '#C5D9EC' }}>You book, you stay, and we go at your child’s pace. Tell us about anything they find hard in the booking note.</T>
            </View>
            <Skyline height={96} scheme="kids" turning />
          </View>
        )}
        <Load query={services}>
          {(all) => {
            const list = all.filter((v) => v.active && v.category === category);
            return list.length ? list.map((v) => (
              <ServiceLine key={v.id} service={v} onPress={() => router.push({ pathname: '/book/barber', params: { service: v.id, promo: params.promo } })} />
            )) : <Empty title="Nothing on this list yet" body="Check the other one, or ask at the shop." />;
          }}
        </Load>
      </Animated.View>
    </Screen>
  );
}
const s = StyleSheet.create({ kids: { flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: '#12202E', borderRadius: radius.lg, padding: 20, marginBottom: space.sm } });
