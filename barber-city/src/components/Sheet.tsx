import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, radius, space } from '@/theme';

import { ToastView } from './feedback';
import { Press } from './Press';
import { T } from './Text';

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={s.fill} onPress={onClose} accessibilityLabel="Fermer" />
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, space.xl) }]} accessibilityViewIsModal>
          <View style={s.head}>
            <T v="section" style={{ flex: 1 }}>{title}</T>
            <Press onPress={onClose} accessibilityLabel="Fermer" hitSlop={8} style={s.close}><X size={22} color={color.muted} /></Press>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
      <ToastView />
    </Modal>
  );
}
const s = StyleSheet.create({
  fill: { flex: 1 },
  sheet: {
    backgroundColor: color.raised, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingHorizontal: space.xl, paddingTop: space.lg,
    maxHeight: '88%', width: '100%', maxWidth: 640, alignSelf: 'center', boxShadow: '0 -20px 60px rgba(0,0,0,0.6)',
  },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: space.md },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
});
