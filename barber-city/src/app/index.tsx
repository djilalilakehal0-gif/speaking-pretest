import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Skyline, Wordmark } from '@/components/Logo';
import { T } from '@/components/Text';
import { ONBOARDED } from '@/lib/keys';
import { barbersQuery, servicesQuery, shopQuery } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { color, space } from '@/theme';

/** Splash: the skyline rises while the shop, the session and the catalogue load behind it. */
export default function Splash() {
  const still = useReducedMotion();
  const client = useQueryClient();
  const { ready, userId, isAdmin, isStaff } = useSession();
  const [played, setPlayed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const rise = useSharedValue(still ? 0 : 1);

  useEffect(() => {
    rise.value = withDelay(120, withTiming(0, { duration: 900, easing: Easing.out(Easing.exp) }));
    const timer = setTimeout(() => setPlayed(true), still ? 300 : 1500);
    return () => clearTimeout(timer);
  }, [rise, still]);

  useEffect(() => {
    void client.prefetchQuery(servicesQuery);
    void client.prefetchQuery(barbersQuery);
    client.ensureQueryData(shopQuery).then(() => setLoaded(true), (e) => setError(errorText(e)));
  }, [client, attempt]);

  useEffect(() => {
    if (!played || !loaded || !ready) return;
    void AsyncStorage.getItem(ONBOARDED).then((seen) => {
      if (isAdmin) router.replace('/manage');
      else if (isStaff) router.replace('/manage/calendar');
      else router.replace(seen || userId ? '/home' : '/onboarding');
    });
  }, [played, loaded, ready, userId, isAdmin, isStaff]);

  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: rise.value * 150 }] }));
  return (
    <View style={s.fill}>
      <View style={{ height: 150, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Animated.View style={lift}><Skyline height={150} turning /></Animated.View>
      </View>
      <View style={s.ground} />
      <Animated.View entering={still ? undefined : FadeIn.delay(650).duration(500)}><Wordmark size={40} /></Animated.View>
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
  ground: { width: 210, height: 1, backgroundColor: color.goldDeep, marginBottom: space.lg },
});
