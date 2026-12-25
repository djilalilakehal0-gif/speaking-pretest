import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, radius, space } from '@/theme';

import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';

export type TabItem = { title: string; icon: LucideIcon };

/** Floating glass tab bar. Only routes listed in `items` are shown. */
export function TabBar({ state, emitter, navigateToTab, items }: BottomTabBarProps & { items: Record<string, TabItem> }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[s.wrap, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
      <LinearGradient pointerEvents="none" colors={['rgba(8,8,8,0)', 'rgba(8,8,8,0.92)', color.ink]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <Glass style={s.bar}>
        <View style={{ flexDirection: 'row' }} accessibilityRole="tablist">
          {state.routes.map((route, i) => {
            const item = items[route.name];
            if (!item) return null;
            const on = state.index === i;
            return (
              <Press key={route.key} accessibilityRole="tab" accessibilityLabel={item.title} aria-selected={on} accessibilityState={{ selected: on }} style={s.tab}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!on && !event.defaultPrevented) navigateToTab(route.key);
                }}>
                <item.icon size={22} color={on ? color.gold : color.muted} strokeWidth={on ? 2.2 : 1.8} />
                <T v="small" c={on ? 'gold' : 'muted'} style={{ fontSize: 12, lineHeight: 16 }} maxFontSizeMultiplier={1.1} numberOfLines={1}>{item.title}</T>
              </Press>
            );
          })}
        </View>
      </Glass>
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: space.xl, paddingHorizontal: space.lg, alignItems: 'center' },
  bar: { borderRadius: radius.lg, width: '100%', maxWidth: 520 },
  tab: { flex: 1, minHeight: 62, alignItems: 'center', justifyContent: 'center', gap: 3 },
});
