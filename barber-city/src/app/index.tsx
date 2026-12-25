import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { T } from '@/components/Text';
import { ONBOARDED } from '@/lib/keys';
import { barbersQuery, servicesQuery, shopQuery } from '@/lib/api';
import { isShopApp } from '@/lib/env';
import { errorText } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { color, space } from '@/theme';

const NATIVE = 190; // imageWidth of the system splash in app.config.ts
const SIZE = 288;

/** Splash: the emblem settles in where the system splash left it, while the shop, the session and the catalogue load behind it. */
export default function Splash() {
  const still = useReducedMotion();
  const client = useQueryClient();
  const { ready, userId, isAdmin, isStaff } = useSession();
  const [played, setPlayed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const scale = useSharedValue(still ? 1 : NATIVE / SIZE);

  useEffect(() => {
    scale.value = withDelay(120, withTiming(1, { duration: 900, easing: Easing.out(Easing.exp) }));
    const timer = setTimeout(() => setPlayed(true), still ? 300 : 1500);
    return () => clearTimeout(timer);
  }, [scale, still]);

  useEffect(() => {
    void client.prefetchQuery(servicesQuery);
    void client.prefetchQuery(barbersQuery);
    client.ensureQueryData(shopQuery).then(() => setLoaded(true), (e) => setError(errorText(e)));
  }, [client, attempt]);

  useEffect(() => {
    if (!played || !loaded || !ready) return;
    if (isShopApp) {
      router.replace(!userId ? '/sign-in' : isAdmin ? '/manage' : isStaff ? '/manage/calendar' : '/no-access');
      return;
    }
    void AsyncStorage.getItem(ONBOARDED).then((seen) => router.replace(seen || userId ? '/home' : '/onboarding'));
  }, [played, loaded, ready, userId, isAdmin, isStaff]);

  const grow = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={s.fill}>
      <Animated.View style={grow}><Logo size={SIZE} /></Animated.View>
      {error && (
        <View style={{ position: 'absolute', bottom: 64, alignItems: 'center', gap: space.md, paddingHorizontal: space.xl }}>
          <T c="muted" center>{error}</T>
          <Button title="Try again" compact onPress={() => { setError(null); setAttempt((n) => n + 1); }} />
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
});
