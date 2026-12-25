import { router } from 'expo-router';
import { Bell, LogOut, Scissors, Settings, Smartphone, Tag, UserRound, UsersRound, Wallet } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { Avatar, Row, Section } from '@/components/bits';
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
    <Screen tabs title="More">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.md }}>
        <Avatar name={profile.full_name} size={64} />
        <View><T v="section">{profile.full_name}</T><T v="label" c="muted">{ROLES[profile.role]}</T></View>
      </View>
      {isAdmin && (
        <>
          <Row icon={Scissors} title="Services" sub="Prices, durations and descriptions" onPress={() => router.push('/manage/services')} />
          <Row icon={UsersRound} title="Team" sub="Barbers, shifts and time off" onPress={() => router.push('/manage/team')} />
          <Row icon={Tag} title="Offers" sub="Codes and discounts" onPress={() => router.push('/manage/offers')} />
          <Row icon={Wallet} title="Payments" sub="What came in and what is owed" onPress={() => router.push('/manage/payments')} />
          <Row icon={Settings} title="Shop settings" sub="Opening hours, closures and booking rules" onPress={() => router.push('/manage/settings')} />
        </>
      )}
      <Section title="You">
        <Row icon={Bell} title="Notifications" onPress={() => router.push('/notifications')} />
        {push === 'ask' && <Row title="Allow alerts on this phone" sub="Hear about new bookings straight away" onPress={() => void registerPush(true).then(setPush)} />}
        {push === 'blocked' && <Row title="Alerts are off for this phone" sub="Turn them on in your phone’s settings" onPress={() => void Linking.openSettings()} />}
        <Row icon={UserRound} title="Your details" onPress={() => router.push('/edit-profile')} />
        <Row icon={Smartphone} title="Open the customer app" sub="See what your customers see" onPress={() => router.push('/home')} />
        <Row icon={LogOut} title="Sign out" onPress={() => void signOut().then(() => router.replace('/home'))} />
      </Section>
    </Screen>
  );
}
