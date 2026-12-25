import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Loading, Row, Section } from '@/components/bits';
import { Button } from '@/components/Button';
import { DeleteAccountRow } from '@/components/DeleteAccountRow';
import { useToast } from '@/components/feedback';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { useSession } from '@/lib/session';
import { space } from '@/theme';

/** The shop app, signed in with an account that isn't on the team (yet). */
export default function NoAccess() {
  const { ready, session, userId, isStaff, signOut } = useSession();
  const client = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!ready) return <Screen><Loading /></Screen>;
  if (!session) return <Redirect href="/sign-in" />;
  if (isStaff) return <Redirect href="/" />;

  const check = async () => {
    setBusy(true);
    await client.refetchQueries({ queryKey: ['profile', userId] });
    setBusy(false);
    // Once access is given this screen has already moved on, and the message goes unseen.
    if (client.getQueryData<{ role: string }>(['profile', userId])?.role === 'customer') toast('No access yet.');
  };
  return (
    <Screen>
      <View style={{ marginTop: space.xxl, gap: space.md }}>
        <Logo size={112} />
        <T v="hero">Waiting for access</T>
        <T c="muted">This app is for the Barber City team. Ask the owner to open Customers, find your name and give you a role.</T>
        <T c="muted">You’re signed in as {session.user.email}.</T>
        <Button title="Check again" onPress={() => void check()} busy={busy} style={{ marginTop: space.md }} />
      </View>
      <Section title="Account">
        <Row icon={LogOut} title="Sign out" onPress={() => void signOut().then(() => router.replace('/sign-in'))} />
        <DeleteAccountRow />
      </Section>
    </Screen>
  );
}
