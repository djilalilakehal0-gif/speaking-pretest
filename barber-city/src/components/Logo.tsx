import logo from '@assets/logo.webp';
import { Image } from 'expo-image';
import { View } from 'react-native';

import { Pole, type PoleScheme } from './Pole';
import { T } from './Text';

/** The full emblem. Its lettering reads from about 90 points up. */
export function Logo({ size = 104 }: { size?: number }) {
  return <Image source={logo} accessibilityLabel="Barber City" style={{ width: size, height: size }} contentFit="contain" priority="high" />;
}

// Barber poles as towers: the "city" in the name.
const TOWERS = [0.52, 0.8, 1, 0.68, 0.42];

export function Skyline({ height = 72, turning, scheme }: { height?: number; turning?: boolean; scheme?: PoleScheme }) {
  const width = height * 0.15;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: width * 0.28 }}>
      {TOWERS.map((t, i) => <Pole key={i} width={width} height={height * t} turning={turning} scheme={scheme} />)}
    </View>
  );
}

export function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <T v="section" c="gold" accessibilityLabel="Barber City" style={{ fontSize: size, lineHeight: size * 1.25 }} maxFontSizeMultiplier={1.1}>
      Barber City
    </T>
  );
}
