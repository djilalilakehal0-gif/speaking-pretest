import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { color, metal, radius, space } from '@/theme';

import { Press } from './Press';
import { T } from './Text';

type Props = {
  title: string;
  onPress: () => void;
  kind?: 'gold' | 'outline' | 'plain' | 'danger';
  icon?: LucideIcon;
  busy?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, kind = 'gold', icon: Icon, busy, disabled, compact, style }: Props) {
  const off = disabled || busy;
  const ink = kind === 'gold' ? 'onGold' : kind === 'danger' ? 'burgundyText' : kind === 'plain' ? 'gold' : 'white';
  return (
    <Press onPress={onPress} disabled={off} accessibilityLabel={title} accessibilityState={{ disabled: !!off, busy: !!busy }}
      style={[s.base, compact && s.compact, kind !== 'gold' && s[kind], disabled && !busy && { opacity: 0.4 }, style]}>
      {kind === 'gold' && <LinearGradient colors={metal} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      {/* the label keeps its place while busy, so the button never changes width */}
      <View style={[s.row, busy && { opacity: 0 }]}>
        {Icon && <Icon size={18} color={color[ink]} />}
        <T v={compact ? 'label' : 'strong'} c={ink} numberOfLines={1}>{title}</T>
      </View>
      {busy && <ActivityIndicator color={color[ink]} style={StyleSheet.absoluteFill} />}
    </Press>
  );
}

const s = StyleSheet.create({
  base: { minHeight: 54, borderRadius: radius.md, paddingHorizontal: space.xl, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  compact: { minHeight: 44, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  outline: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)' },
  plain: { paddingHorizontal: space.sm },
  danger: { borderWidth: 1, borderColor: 'rgba(240,154,166,0.4)' },
});
