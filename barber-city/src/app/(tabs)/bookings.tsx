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
      <Screen tabs title="Rendez-vous">
        <Empty title="Retrouvez vos rendez-vous ici" body="Connectez-vous pour voir, déplacer ou annuler vos rendez-vous." action="Se connecter" onAction={() => router.push('/sign-in')} />
      </Screen>
    );
  }
  return (
    <Screen tabs title="Rendez-vous" scroll={false}>
      <Segmented label="Afficher" value={tab} onChange={setTab} options={[{ value: 'next', label: 'À venir' }, { value: 'past', label: 'Historique' }]} />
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
                ? <Empty title="Aucun rendez-vous prévu" body="Choisissez une prestation et l’heure qui vous convient." action="Réserver une coupe" onAction={() => router.push('/services')} />
                : <Empty title="Aucune visite passée" body="Après votre passage au salon, vos visites sont conservées ici." />} />
          );
        }}
      </Load>
    </Screen>
  );
}
