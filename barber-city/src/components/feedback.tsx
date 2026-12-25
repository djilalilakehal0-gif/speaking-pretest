import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, radius, space } from '@/theme';

import { Button } from './Button';
import { Glass } from './Glass';
import { T } from './Text';

type Question = { title: string; body?: string; yes: string; no?: string; danger?: boolean };
const ToastContext = createContext<(text: string) => void>(() => {});
const MessageContext = createContext<{ message: { id: number; text: string } | null; clear: () => void }>({ message: null, clear: () => {} });
const ConfirmContext = createContext<(q: Question) => Promise<boolean>>(async () => false);
export const useToast = () => useContext(ToastContext);
/** `await confirm({...})` resolves to true when the person agrees. */
export const useConfirm = () => useContext(ConfirmContext);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const resolve = useRef<(v: boolean) => void>(() => {});

  const toast = useCallback((text: string) => {
    setMessage({ id: Date.now(), text });
    AccessibilityInfo.announceForAccessibility(text);
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), Math.max(3000, message.text.length * 65));
    return () => clearTimeout(timer);
  }, [message]);

  const confirm = useCallback((q: Question) => new Promise<boolean>((r) => { resolve.current = r; setQuestion(q); }), []);
  const shown = useMemo(() => ({ message, clear: () => setMessage(null) }), [message]);
  const answer = (v: boolean) => { setQuestion(null); resolve.current(v); };

  return (
    <ToastContext.Provider value={toast}>
      <MessageContext.Provider value={shown}>
      <ConfirmContext.Provider value={confirm}>
        {children}
        <ToastView />
        <Modal visible={!!question} transparent animationType="fade" onRequestClose={() => answer(false)} statusBarTranslucent>
          <View style={s.scrim}>
            <View style={s.dialog} accessibilityViewIsModal>
              <T v="section">{question?.title}</T>
              {question?.body && <T c="muted">{question.body}</T>}
              <View style={{ gap: space.sm, marginTop: space.md }}>
                <Button title={question?.yes ?? ''} kind={question?.danger ? 'danger' : 'gold'} onPress={() => answer(true)} />
                <Button title={question?.no ?? 'Pas maintenant'} kind="plain" onPress={() => answer(false)} />
              </View>
            </View>
          </View>
        </Modal>
      </ConfirmContext.Provider>
      </MessageContext.Provider>
    </ToastContext.Provider>
  );
}

/** The current message. Sheets show it too: they cover whatever is behind them. */
export function ToastView() {
  const insets = useSafeAreaInsets();
  const { message, clear } = useContext(MessageContext);
  return message && (
    <Animated.View key={message.id} entering={FadeInUp.duration(220).reduceMotion(ReduceMotion.System)} exiting={FadeOutUp.duration(160)}
      style={[s.toast, { top: insets.top + space.sm }]}>
      <Pressable onPress={() => clear()} accessibilityRole="alert" accessibilityLabel={message.text}>
        <Glass style={s.toastBox}><T v="label">{message.text}</T></Glass>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  toast: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center', zIndex: 10 },
  toastBox: { borderRadius: radius.md, paddingVertical: space.md, paddingHorizontal: space.lg, maxWidth: 480 },
  scrim: { flex: 1, backgroundColor: color.scrim, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  dialog: { width: '100%', maxWidth: 400, backgroundColor: color.raised, borderRadius: radius.lg, padding: space.xl, gap: space.sm },
});
