import { router } from 'expo-router';
import { Bell, LogOut, Scissors, Settings, Tag, UserRound, UsersRound, Wallet } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { Avatar, Row, Section } from '@/components/bits';
import { DeleteAccountRow } from '@/components/DeleteAccountRow';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { pushState, registerPush, type PushState } from '@/lib/push';
import { useSession } from '@/lib/session';
import { ROLES } from '@/lib/labels';
import { space } from '@/theme';

export default function More() {
  const { profile, isAdmin, signOut } = useSession();
  const [push, setPush] = useState<PushState>('unsupported');
  useEffect(() => { void pushState().then(setPush); }, []);
  if (!profile) return null;
  return (
    <Screen tabs title="Plus">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.md }}>
        <Avatar name={profile.full_name} size={64} />
        <View><T v="section">{profile.full_name}</T><T v="label" c="muted">{ROLES[profile.role]}</T></View>
      </View>
      {isAdmin && (
        <>
          <Row icon={Scissors} title="Prestations" sub="Prix, durées et descriptions" onPress={() => router.push('/manage/services')} />
          <Row icon={UsersRound} title="Équipe" sub="Barbiers, horaires et absences" onPress={() => router.push('/manage/team')} />
          <Row icon={Tag} title="Offres" sub="Codes et réductions" onPress={() => router.push('/manage/offers')} />
          <Row icon={Wallet} title="Paiements" sub="Ce qui est encaissé et ce qui reste dû" onPress={() => router.push('/manage/payments')} />
          <Row icon={Settings} title="Réglages du salon" sub="Horaires, fermetures et règles de réservation" onPress={() => router.push('/manage/settings')} />
        </>
      )}
      <Section title="Vous">
        <Row icon={Bell} title="Notifications" onPress={() => router.push('/notifications')} />
        {push === 'ask' && <Row title="Autoriser les alertes sur ce téléphone" sub="Soyez prévenu dès qu’un rendez-vous est pris" onPress={() => void registerPush(true).then(setPush)} />}
        {push === 'blocked' && <Row title="Les alertes sont désactivées sur ce téléphone" sub="Activez-les dans les réglages du téléphone" onPress={() => void Linking.openSettings()} />}
        <Row icon={UserRound} title="Vos coordonnées" onPress={() => router.push('/edit-profile')} />
        <Row icon={LogOut} title="Se déconnecter" onPress={() => void signOut().then(() => router.replace('/sign-in'))} />
        <DeleteAccountRow />
      </Section>
    </Screen>
  );
}
