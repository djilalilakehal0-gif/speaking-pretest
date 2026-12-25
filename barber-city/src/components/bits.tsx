import type { UseQueryResult } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';

import { errorText } from '@/lib/errors';
import type { Status } from '@/lib/types';
import { color, radius, space } from '@/theme';

import { Button } from './Button';
import { Press } from './Press';
import { Skyline } from './Logo';
import { T } from './Text';

// ---- loading, failing, empty

export function Loading() {
  return <View style={s.center} accessibilityLabel="Loading"><ActivityIndicator color={color.gold} /></View>;
}
export function Empty({ title, body, action, onAction }: { title: string; body?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.center}>
      <View style={{ opacity: 0.55, marginBottom: space.lg }}><Skyline height={56} /></View>
      <T v="section" center>{title}</T>
      {body && <T c="muted" center style={{ maxWidth: 340 }}>{body}</T>}
      {action && onAction && <Button title={action} onPress={onAction} compact style={{ marginTop: space.lg }} />}
    </View>
  );
}
/** Renders data once it exists. A failed refresh keeps showing what we already had. */
export function Load<D>({ query, children }: { query: Pick<UseQueryResult<D>, 'data' | 'error' | 'refetch'>; children: (data: NonNullable<D>) => ReactNode }) {
  if (query.data !== undefined && query.data !== null) return <>{children(query.data as NonNullable<D>)}</>;
  if (query.error) return <Empty title="This didn’t load" body={errorText(query.error)} action="Try again" onAction={() => void query.refetch()} />;
  if (query.data === null) return <Empty title="Nothing here" body="It may have been removed." />;
  return <Loading />;
}

// ---- choosing

export function Chip({ label, on, onPress, disabled, icon: Icon }: { label: string; on: boolean; onPress: () => void; disabled?: boolean; icon?: LucideIcon }) {
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityState={{ selected: on, disabled }} aria-selected={on} style={[s.chip, on && s.chipOn, disabled && { opacity: 0.35 }]}>
      {Icon && <Icon size={16} color={on ? color.onGold : color.muted} />}
      <T v="label" c={on ? 'onGold' : 'white'}>{label}</T>
    </Press>
  );
}
export const Wrap = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.wrap, style]}>{children}</View>;

export function Segmented<V extends string>({ options, value, onChange, label }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void; label: string }) {
  return (
    <View style={s.segmented} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((o) => (
        <Press key={o.value} accessibilityRole="tab" aria-selected={o.value === value} accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)} style={[s.segment, o.value === value && s.segmentOn]}>
          <T v="label" c={o.value === value ? 'white' : 'muted'}>{o.label}</T>
        </Press>
      ))}
    </View>
  );
}
export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}><T v="strong">{label}</T>{hint && <T v="small" c="muted">{hint}</T>}</View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} thumbColor={color.white} ios_backgroundColor={color.surface}
        trackColor={{ true: color.goldDeep, false: '#3A3835' }} {...{ activeThumbColor: color.goldPale }} />
    </View>
  );
}

// ---- lists

export function Row({ title, sub, right, icon: Icon, onPress, danger, left }: {
  title: string; sub?: string; right?: ReactNode; icon?: LucideIcon; left?: ReactNode; onPress?: () => void; danger?: boolean;
}) {
  const body = (
    <>
      {left ?? (Icon && <Icon size={20} color={danger ? color.burgundyText : color.gold} />)}
      <View style={{ flex: 1 }}>
        <T v="strong" c={danger ? 'burgundyText' : 'white'}>{title}</T>
        {sub ? <T v="small" c="muted">{sub}</T> : null}
      </View>
      {typeof right === 'string' ? <T v="label" c="muted">{right}</T> : right}
      {onPress && !danger && <ChevronRight size={18} color={color.faint} />}
    </>
  );
  return onPress ? <Press onPress={onPress} style={s.row}>{body}</Press> : <View style={s.row}>{body}</View>;
}
export function Section({ title, action, children, style }: { title: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: space.xxl }, style]}>
      <View style={s.sectionHead}><T v="section" style={{ flex: 1 }}>{title}</T>{action}</View>
      {children}
    </View>
  );
}
export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.panel, style]}>{children}</View>;

// ---- people

export function Avatar({ name, photo, size = 56, shape = 'round' }: { name: string; photo?: string | null; size?: number; shape?: 'round' | 'arch' }) {
  const height = shape === 'arch' ? size * 1.28 : size;
  const corners = shape === 'arch'
    ? { borderTopLeftRadius: size / 2, borderTopRightRadius: size / 2, borderBottomLeftRadius: radius.sm, borderBottomRightRadius: radius.sm }
    : { borderRadius: size / 2 };
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
  return (
    <View style={[s.avatar, { width: size, height }, corners]} aria-hidden>
      {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        : <T v="section" c="gold" style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }} maxFontSizeMultiplier={1}>{initials}</T>}
    </View>
  );
}

const STATUS: Record<Status, { label: string; c: 'gold' | 'sage' | 'burgundyText' | 'muted' }> = {
  confirmed: { label: 'Confirmed', c: 'gold' },
  completed: { label: 'Completed', c: 'sage' },
  cancelled: { label: 'Cancelled', c: 'muted' },
  no_show: { label: 'No-show', c: 'burgundyText' },
};
export function StatusTag({ status }: { status: Status }) {
  const { label, c } = STATUS[status];
  return (
    <View style={s.status}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color[c] }} /><T v="label" c={c}>{label}</T></View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: space.huge, gap: space.sm, flexGrow: 1 },
  chip: {
    minHeight: 44, minWidth: 44, paddingHorizontal: space.lg, borderRadius: radius.sm + 2, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6,
  },
  chipOn: { backgroundColor: color.gold, borderColor: color.gold },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  segmented: { flexDirection: 'row', backgroundColor: color.surface, borderRadius: radius.md, padding: 4 },
  segment: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md - 4 },
  segmentOn: { backgroundColor: '#33302B' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 64, paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.line },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md, minHeight: 32 },
  panel: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space.xl - 4 },
  avatar: { backgroundColor: color.raised, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(210,174,98,0.35)' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7 },
});
