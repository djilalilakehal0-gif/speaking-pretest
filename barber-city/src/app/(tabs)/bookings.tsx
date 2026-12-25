import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { AppointmentCard } from '@/components/AppointmentCard';
import { Empty, Load, Segmented } from '@/components/bits';
import { Screen, TAB_BAR_SPACE } from '@/components/Screen';
import { useMyAppointments } from '@/lib/api';
import { useSession } from '@/lib/session';
import { space } from '@/theme';

export default function Bookings() {
  const { session } = useSession();
  const mine = useMyAppointments();
  const [tab, setTab] = useState<'next' | 'past'>('next');
  if (!session) {
    return (
      <Screen tabs title="Bookings">
        <Empty title="Your visits live here" body="Sign in to see, move or cancel your bookings." action="Sign in" onAction={() => router.push('/sign-in')} />
      </Screen>
    );
  }
  return (
    <Screen tabs title="Bookings" scroll={false}>
      <Segmented label="Show" value={tab} onChange={setTab} options={[{ value: 'next', label: 'Upcoming' }, { value: 'past', label: 'History' }]} />
      <View style={{ height: space.lg }} />
      <Load query={mine}>
        {(all) => {
          const now = new Date();
          const next = all.filter((a) => a.status === 'confirmed' && new Date(a.ends_at) > now).reverse();
          const past = all.filter((a) => !next.includes(a));
          return (
            <FlatList data={tab === 'next' ? next : past} keyExtractor={(a) => a.id} renderItem={({ item }) => <AppointmentCard a={item} />}
              onRefresh={() => void mine.refetch()} refreshing={mine.isRefetching} showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + space.xxl, flexGrow: 1 }}
              ListEmptyComponent={tab === 'next'
                ? <Empty title="No visits booked" body="Pick a service and a time that suits you." action="Book a haircut" onAction={() => router.push('/services')} />
                : <Empty title="No past visits" body="Once you’ve been in, your visits are kept here." />} />
          );
        }}
      </Load>
    </Screen>
  );
}
