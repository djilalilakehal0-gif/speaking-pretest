import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Avatar, Empty, Load, Section } from '@/components/bits';
import { Screen } from '@/components/Screen';
import { ServiceLine } from '@/components/ServiceLine';
import { T } from '@/components/Text';
import { barbersQuery, servicesQuery } from '@/lib/api';
import { WEEK_ORDER, WEEKDAYS } from '@/lib/time';
import { space } from '@/theme';

export default function BarberProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const barbers = useQuery(barbersQuery);
  const services = useQuery(servicesQuery);
  return (
    <Screen back>
      <Load query={barbers}>
        {(list) => {
          const b = list.find((x) => x.id === id && x.active);
          if (!b) return <Empty title="Not at the shop any more" body="This barber isn’t taking bookings." action="See services" onAction={() => router.replace('/services')} />;
          const menu = services.data?.filter((v) => v.active && b.serviceIds.includes(v.id)) ?? [];
          const days = WEEK_ORDER.filter((d) => b.hours.some((h) => h.weekday === d)).map((d) => WEEKDAYS[d].slice(0, 3)).join(', ');
          return (
            <>
              <View style={{ alignItems: 'center', gap: space.xs }}>
                <Avatar name={b.name} photo={b.photo_url} size={190} shape="arch" />
                <T v="hero" center style={{ marginTop: space.lg }}>{b.name}</T>
                <T c="gold" center>{b.title}</T>
                {b.bio ? <T c="muted" center style={{ maxWidth: 420, marginTop: space.sm }}>{b.bio}</T> : null}
                {days ? <T v="label" c="muted" center>Works {days}</T> : null}
              </View>
              <Section title={`Book with ${b.name.split(' ')[0]}`}>
                {menu.map((v) => <ServiceLine key={v.id} service={v} onPress={() => router.push({ pathname: '/book/time', params: { service: v.id, barber: b.id } })} />)}
              </Section>
            </>
          );
        }}
      </Load>
    </Screen>
  );
}
