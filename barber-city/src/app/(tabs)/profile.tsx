import { router } from 'expo-router';
import { Baby, Bell, LogOut, UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { Avatar, Empty, Row, Section, Toggle } from '@/components/bits';
import { DeleteAccountRow } from '@/components/DeleteAccountRow';
import { useToast } from '@/components/feedback';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { useChildren, useSaveProfile } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { pushState, registerPush, type PushState } from '@/lib/push';
import { useSession } from '@/lib/session';
import { space } from '@/theme';

export default function Profile() {
  const { session, profile, signOut } = useSession();
  const children = useChildren();
  const save = useSaveProfile();
  const toast = useToast();
  const [push, setPush] = useState<PushState>('unsupported');
  useEffect(() => { void pushState().then(setPush); }, []);

  if (!session || !profile) {
    return (
      <Screen tabs title="Profil">
        <Empty title="Créez votre espace" body="Avec un compte, vous réservez, ajoutez vos enfants et recevez des rappels." action="Se connecter ou s’inscrire" onAction={() => router.push('/sign-in')} />
      </Screen>
    );
  }
  const set = (values: Parameters<typeof save.mutate>[0]) => save.mutate(values, { onError: (e) => toast(errorText(e)) });
  const count = children.data?.length ?? 0;

  return (
    <Screen tabs title="Profil">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.md }}>
        <Avatar name={profile.full_name} size={72} />
        <View style={{ flex: 1 }}><T v="section">{profile.full_name || 'Ajoutez votre nom'}</T><T v="label" c="muted">{session.user.email}</T></View>
      </View>
      <Row icon={UserRound} title="Vos coordonnées" sub={profile.phone ?? 'Ajoutez un numéro de téléphone'} onPress={() => router.push('/edit-profile')} />
      <Row icon={Baby} title="Vos enfants" sub={count ? `${count} ajouté${count > 1 ? 's' : ''}` : 'Ajoutez un enfant pour réserver pour lui'} onPress={() => router.push('/children')} />
      <Row icon={Bell} title="Notifications" sub="Confirmations, rappels et offres" onPress={() => router.push('/notifications')} />

      <Section title="Messages">
        {push === 'ask' && <Row title="Autoriser les alertes sur ce téléphone" sub="Recevez vos rappels même quand l’application est fermée" onPress={() => void registerPush(true).then(setPush)} />}
        {push === 'blocked' && <Row title="Les alertes sont désactivées sur ce téléphone" sub="Activez-les dans les réglages du téléphone" onPress={() => void Linking.openSettings()} />}
        <Toggle label="Rappels de rendez-vous" hint="Un message avant chaque rendez-vous" value={profile.reminders_enabled} onChange={(v) => set({ reminders_enabled: v })} />
        <Toggle label="Offres" hint="Des réductions de temps en temps, seulement si vous le souhaitez" value={profile.offers_enabled} onChange={(v) => set({ offers_enabled: v })} />
      </Section>
      <Section title="Compte">
        <Row icon={LogOut} title="Se déconnecter" onPress={() => void signOut().then(() => router.replace('/home'))} />
        <DeleteAccountRow />
      </Section>
    </Screen>
  );
}
