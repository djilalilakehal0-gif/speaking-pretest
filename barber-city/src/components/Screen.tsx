import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, MAX_WIDTH, MAX_WIDTH_WIDE, space } from '@/theme';

import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';

export const TAB_BAR_SPACE = 96;

export function goBack(fallback: Parameters<typeof router.replace>[0] = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function BackButton() {
  return (
    <Press onPress={() => goBack()} accessibilityLabel="Retour" hitSlop={8} style={s.back}>
      <ChevronLeft size={24} color={color.white} />
    </Press>
  );
}

type Props = {
  children: ReactNode;
  title?: string;
  back?: boolean;
  action?: ReactNode;
  /** Pinned under the content, above the keyboard. */
  footer?: ReactNode;
  tabs?: boolean;
  wide?: boolean;
  scroll?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
};

export function Screen({ children, title, back, action, footer, tabs, wide, scroll = true, onRefresh, refreshing = false }: Props) {
  const insets = useSafeAreaInsets();
  const column = [s.column, { maxWidth: wide ? MAX_WIDTH_WIDE : MAX_WIDTH }];
  const bottom = tabs ? TAB_BAR_SPACE + insets.bottom : footer ? space.xl : space.xxl + insets.bottom;
  const head = (title || back || action) && (
    <View style={s.head}>
      {back && <BackButton />}
      {title ? <T v="title" style={{ flex: 1 }}>{title}</T> : <View style={{ flex: 1 }} />}
      {action}
    </View>
  );

  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? (
        <ScrollView
          style={s.fill} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive"
          contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: bottom }}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.gold} colors={[color.gold]} /> : undefined}>
          <View style={column}>{head}{children}</View>
        </ScrollView>
      ) : (
        <View style={[s.fill, column, { paddingTop: insets.top + space.md }]}>{head}{children}</View>
      )}
      {footer && (
        <Glass style={{ borderWidth: 0, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md, paddingBottom: Math.max(insets.bottom, space.lg) }}>
          <View style={column}>{footer}</View>
        </Glass>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: '100%', alignSelf: 'center', paddingHorizontal: space.xl - 4 },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: space.sm, marginBottom: space.lg },
  back: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
});
