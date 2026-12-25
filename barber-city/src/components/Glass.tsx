import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { color } from '@/theme';

/** Frosted panel. Android gets a denser tint instead of live blur, which costs frames there. */
export function Glass({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.base, style]}>
      {Platform.OS === 'android' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(19,19,18,0.95)' }]} />
      ) : (
        <BlurView intensity={40} tint="dark" style={[StyleSheet.absoluteFill, { backgroundColor: color.glass }]} />
      )}
      {children}
    </View>
  );
}
const s = StyleSheet.create({ base: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.18)' } });
