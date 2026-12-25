import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Load } from '@/components/bits';
import { Button } from '@/components/Button';
import { Skyline } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { appointmentQuery, useShop } from '@/lib/api';
import { pushState, registerPush } from '@/lib/push';
import { dayOf, formatDay, timeOf } from '@/lib/time';
import { color, space } from '@/theme';

export default function Done() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tz } = useShop();
  const booking = useQuery(appointmentQuery(id));
  const still = useReducedMotion();
  const rise = useSharedValue(still ? 0 : 1);
  const [canAsk, setCanAsk] = useState(false);
  useEffect(() => {
    rise.value = withTiming(0, { duration: 800, easing: Easing.out(Easing.exp) });
    void pushState().then((p) => setCanAsk(p === 'ask'));
  }, [rise]);
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: rise.value * 130 }] }));

  return (
    <Screen footer={
      <View style={{ gap: space.sm }}>
        {canAsk && <Button title="Me le rappeler sur ce téléphone" onPress={() => void registerPush(true).then(() => setCanAsk(false))} />}
        <Button title="Voir le rendez-vous" kind={canAsk ? 'outline' : 'gold'} onPress={() => router.replace(`/booking/${id}`)} />
        <Button title="Retour à l’accueil" kind="plain" onPress={() => { if (router.canDismiss()) router.dismissAll(); router.replace('/home'); }} />
      </View>
    }>
      <Load query={booking}>
        {(a) => (
          <View style={{ alignItems: 'center', paddingTop: space.huge }}>
            <View style={{ height: 130, overflow: 'hidden', justifyContent: 'flex-end' }}>
              <Animated.View style={lift}><Skyline height={130} turning scheme={a.category === 'children' ? 'kids' : 'gold'} /></Animated.View>
            </View>
            <View style={s.ground} />
            <Animated.View entering={FadeIn.delay(300).duration(400).reduceMotion(ReduceMotion.System)} style={{ alignItems: 'center', gap: space.sm }}>
              <T v="hero" center>C’est réservé</T>
              <T v="section" c="gold" center>{formatDay(dayOf(a.starts_at, tz), { weekday: 'long', day: 'numeric', month: 'long' })} à {timeOf(a.starts_at, tz)}</T>
              <T c="muted" center>{a.service_name}{a.child_name ? ` pour ${a.child_name}` : ''} avec {a.barber_name}</T>
              <T v="label" c="muted" center style={{ marginTop: space.lg }}>Référence {a.reference}</T>
            </Animated.View>
          </View>
        )}
      </Load>
    </Screen>
  );
}
const s = StyleSheet.create({ ground: { width: 190, height: 1, backgroundColor: color.goldDeep, marginBottom: space.xl } });
