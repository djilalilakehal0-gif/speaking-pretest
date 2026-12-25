import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Polygon, Rect } from 'react-native-svg';

import { color, metal } from '@/theme';

const SCHEMES = {
  gold: [color.gold, color.ink, color.white, color.ink],
  kids: [color.poleRed, color.white, color.poleBlue, color.white],
} as const;
export type PoleScheme = keyof typeof SCHEMES;
const WEIGHTS = [1.5, 0.7, 0.32, 0.7]; // band heights, relative to the width

/** The slanted bands, drawn once and then only translated, so turning costs no redraws. */
const Bands = memo(function Bands({ width, height, scheme }: { width: number; height: number; scheme: PoleScheme }) {
  const colors = SCHEMES[scheme];
  const bands = [];
  const slant = width * 0.9;
  for (let y = -slant, i = 0; y < height; i++) {
    const h = WEIGHTS[i % 4] * width;
    bands.push(<Polygon key={i} fill={colors[i % 4]} points={`0,${y + slant} ${width},${y} ${width},${y + h + 0.5} 0,${y + slant + h + 0.5}`} />);
    y += h;
  }
  return (
    <Svg width={width} height={height}>
      <Rect width={width} height={height} fill={colors[1]} />
      {bands}
    </Svg>
  );
});

type Props = { width: number; height: number; scheme?: PoleScheme; turning?: boolean; caps?: boolean };

/** The barber pole: the brand's one ornament. */
export const Pole = memo(function Pole({ width, height, scheme = 'gold', turning = false, caps = true }: Props) {
  const still = useReducedMotion();
  const period = WEIGHTS.reduce((a, b) => a + b) * width;
  const offset = useSharedValue(0);
  useEffect(() => {
    if (!turning || still) return;
    offset.value = 0;
    offset.value = withRepeat(withTiming(-period, { duration: 3600, easing: Easing.linear }), -1);
  }, [turning, still, period, offset]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const cap = width * 0.5;
  const tube = caps ? height - cap * 2 : height;

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: width * 1.3, height, alignItems: 'center' }}>
      {caps && <Cap width={width} height={cap} top />}
      <View style={{ width, height: tube, overflow: 'hidden', borderRadius: caps ? 0 : width / 2 }}>
        <Animated.View style={slide}>
          <Bands width={width} height={tube + period} scheme={scheme} />
        </Animated.View>
        <LinearGradient
          style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          colors={['rgba(0,0,0,0.55)', 'rgba(255,255,255,0.22)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.6)']} locations={[0, 0.32, 0.55, 1]}
        />
      </View>
      {caps && <Cap width={width} height={cap} />}
    </View>
  );
});

function Cap({ width, height, top }: { width: number; height: number; top?: boolean }) {
  const r = height * 0.7;
  return (
    <LinearGradient
      colors={metal} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.2 }}
      style={{ width: width * 1.3, height, borderRadius: height * 0.18, ...(top ? { borderTopLeftRadius: r, borderTopRightRadius: r } : { borderBottomLeftRadius: r, borderBottomRightRadius: r }) }}
    />
  );
}

/** The same pole laid on its side: progress through a booking. */
export function PoleProgress({ value, scheme = 'gold', label }: { value: number; scheme?: PoleScheme; label: string }) {
  const width = useSharedValue(0);
  useEffect(() => { width.value = withTiming(value, { duration: 420, easing: Easing.out(Easing.cubic) }); }, [value, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  const colors = SCHEMES[scheme];
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height: 6, borderRadius: 3, backgroundColor: color.raised, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 6, borderRadius: 3, overflow: 'hidden' }, fill]}>
        <Svg width={MAX_BAR} height={6}>
          <Rect width={MAX_BAR} height={6} fill={colors[1]} />
          {Array.from({ length: Math.ceil(MAX_BAR / 24) }, (_, i) => (
            <Polygon key={i} fill={scheme === 'kids' && i % 2 ? colors[2] : colors[0]} points={`${i * 24 + 6},0 ${i * 24 + 22},0 ${i * 24 + 16},6 ${i * 24},6`} />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}
const MAX_BAR = 1080;
