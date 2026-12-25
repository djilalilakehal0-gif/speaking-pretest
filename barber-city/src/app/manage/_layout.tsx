import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { Loading } from '@/components/bits';
import { useSession } from '@/lib/session';
import { color } from '@/theme';

/** Keeps customers out of the staff area. The database enforces the same rule on its own. */
export default function ManageLayout() {
  const { ready, userId, isStaff, isAdmin } = useSession();
  if (!ready) return <View style={{ flex: 1, backgroundColor: color.ink }}><Loading /></View>;
  if (!userId) return <Redirect href="/sign-in" />;
  if (!isStaff) return <Redirect href="/no-access" />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.ink } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="booking/[id]" />
      <Stack.Screen name="new-booking" />
      <Stack.Protected guard={isAdmin}>
        <Stack.Screen name="services/index" />
        <Stack.Screen name="services/[id]" />
        <Stack.Screen name="team/index" />
        <Stack.Screen name="team/[id]" />
        <Stack.Screen name="offers/index" />
        <Stack.Screen name="offers/[id]" />
        <Stack.Screen name="customer/[id]" />
        <Stack.Screen name="payments" />
        <Stack.Screen name="settings" />
      </Stack.Protected>
    </Stack>
  );
}
