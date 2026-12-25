import scissors from '@assets/photos/scissors.jpg';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { color, space } from '@/theme';

import { Logo } from './Logo';
import { Screen } from './Screen';
import { T } from './Text';

export function AuthFrame({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={s.photo} aria-hidden>
        <Image source={scissors} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
        <LinearGradient colors={['rgba(8,8,8,0.25)', 'rgba(8,8,8,0.55)', color.ink]} style={StyleSheet.absoluteFill} />
      </View>
      <Screen back>
        <View style={{ marginTop: space.sm, marginBottom: space.xl, gap: space.sm }}>
          <Logo size={112} />
          <T v="hero">{title}</T>
          <T c="muted">{body}</T>
        </View>
        {children}
      </Screen>
    </View>
  );
}
const s = StyleSheet.create({ photo: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 } });
