import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 22, stiffness: 420, mass: 0.6 };

export function tap() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync();
}

type Props = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: ReactNode; quiet?: boolean };

/** A pressable that gives slightly under the finger. Runs on the UI thread. */
export function Press({ style, children, onPress, quiet, disabled, ...rest }: Props) {
  const still = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={() => { if (!still) scale.value = withSpring(0.97, SPRING); }}
      onPressOut={() => { scale.value = withSpring(1, SPRING); }}
      onPress={(e) => { if (!quiet) tap(); onPress?.(e); }}
      style={[style, animated]}>
      {children}
    </AnimatedPressable>
  );
}
