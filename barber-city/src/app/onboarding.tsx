import AsyncStorage from '@react-native-async-storage/async-storage';
import chair from '@assets/photos/chair.jpg';
import fade from '@assets/photos/fade.jpg';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, type ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Logo, Skyline } from '@/components/Logo';
import { T } from '@/components/Text';
import { ONBOARDED } from '@/lib/keys';
import { useSession } from '@/lib/session';
import { color, MAX_WIDTH, space } from '@/theme';

const LOGO = 104;
const PAGES = [
  { photo: chair, title: 'Votre fauteuil vous attend', body: 'Voyez tous les créneaux libres du salon et réservez en moins d’une minute.' },
  { photo: fade, title: 'Choisissez votre barbier', body: 'Prenez rendez-vous avec votre barbier, ou avec le premier disponible.' },
  { photo: null, title: 'Venez avec les enfants', body: 'Ajoutez vos enfants une seule fois et réservez pour toute la famille depuis votre compte.' },
];

export default function Onboarding() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const scroller = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;
  // the poles stand between the logo and the words, however short the phone is
  const polesEnd = height - insets.bottom - 176 - 160;
  const poles = Math.max(80, Math.min(380, (width - 2 * space.xl) / 1.2, polesEnd - insets.top - space.lg - LOGO - space.xl));

  const leave = async (to: '/home' | '/sign-up') => {
    await AsyncStorage.setItem(ONBOARDED, '1');
    router.replace('/home');
    if (to !== '/home') router.push(to);
  };
  const next = () => {
    scroller.current?.scrollTo({ x: width * (page + 1), animated: true });
    setPage(page + 1);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.ink }}>
      <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
        onScroll={(e) => setPage(Math.max(0, Math.min(PAGES.length - 1, Math.round(e.nativeEvent.contentOffset.x / width))))}>
        {PAGES.map((p, i) => (
          <View key={p.title} style={{ width, height }} aria-hidden={i !== page}>
            {p.photo ? <Image source={p.photo} style={{ width, height: height * 0.72 }} contentFit="cover" /> : (
              <View style={{ height: polesEnd, alignItems: 'center', justifyContent: 'flex-end' }}><Skyline height={poles} scheme="kids" turning={i === page} /></View>
            )}
            {p.photo && <LinearGradient colors={['rgba(8,8,8,0.35)', 'rgba(8,8,8,0)', color.ink]} locations={[0, 0.3, 1]} style={[StyleSheet.absoluteFill, { height: height * 0.72 + 1 }]} />}
            <View style={[s.words, { bottom: insets.bottom + 176 }]}>
              <T v="hero">{p.title}</T>
              <T c="muted" style={{ fontSize: 17, lineHeight: 26, maxWidth: 380 }}>{p.body}</T>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[s.top, { top: insets.top + space.lg }]}><Logo size={LOGO} /></View>
      <View style={[s.foot, { bottom: insets.bottom + space.lg }]}>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: space.sm }} accessible accessibilityLabel={`Page ${page + 1} sur ${PAGES.length}`}>
          {PAGES.map((p, i) => <View key={p.title} style={{ height: 4, width: i === page ? 28 : 10, borderRadius: 2, backgroundColor: i === page ? color.gold : 'rgba(255,255,255,0.28)' }} />)}
        </View>
        <Button title={last ? (session ? 'Réserver' : 'Créer un compte') : 'Continuer'} onPress={() => (last ? void leave(session ? '/home' : '/sign-up') : next())} />
        <Button title={last ? 'Découvrir d’abord' : 'Passer'} kind="plain" onPress={() => void leave('/home')} />
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  words: { position: 'absolute', left: 0, right: 0, paddingHorizontal: space.xl, gap: space.md, maxWidth: MAX_WIDTH, width: '100%', alignSelf: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, paddingHorizontal: space.xl, gap: space.xs, maxWidth: MAX_WIDTH, width: '100%', alignSelf: 'center' },
});
