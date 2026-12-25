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
      <Screen tabs title="Profile">
        <Empty title="Make it yours" body="With an account you can book, bring the children and get reminders." action="Sign in or join" onAction={() => router.push('/sign-in')} />
      </Screen>
    );
  }
  const set = (values: Parameters<typeof save.mutate>[0]) => save.mutate(values, { onError: (e) => toast(errorText(e)) });
  const count = children.data?.length ?? 0;

  return (
    <Screen tabs title="Profile">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.md }}>
        <Avatar name={profile.full_name} size={72} />
        <View style={{ flex: 1 }}><T v="section">{profile.full_name || 'Add your name'}</T><T v="label" c="muted">{session.user.email}</T></View>
      </View>
      <Row icon={UserRound} title="Your details" sub={profile.phone ?? 'Add a phone number'} onPress={() => router.push('/edit-profile')} />
      <Row icon={Baby} title="Your children" sub={count ? `${count} added` : 'Add a child to book for them'} onPress={() => router.push('/children')} />
      <Row icon={Bell} title="Notifications" sub="Confirmations, reminders and offers" onPress={() => router.push('/notifications')} />

      <Section title="Messages">
        {push === 'ask' && <Row title="Allow alerts on this phone" sub="Get reminders even when the app is closed" onPress={() => void registerPush(true).then(setPush)} />}
        {push === 'blocked' && <Row title="Alerts are off for this phone" sub="Turn them on in your phone’s settings" onPress={() => void Linking.openSettings()} />}
        <Toggle label="Booking reminders" hint="A message before each appointment" value={profile.reminders_enabled} onChange={(v) => set({ reminders_enabled: v })} />
        <Toggle label="Offers" hint="Discounts now and then. Off unless you want them" value={profile.offers_enabled} onChange={(v) => set({ offers_enabled: v })} />
      </Section>
      <Section title="Account">
        <Row icon={LogOut} title="Sign out" onPress={() => void signOut().then(() => router.replace('/home'))} />
        <DeleteAccountRow />
      </Section>
    </Screen>
  );
}
