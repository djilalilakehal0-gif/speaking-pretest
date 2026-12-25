import { Check, ChevronDown, Eye, EyeOff } from 'lucide-react-native';
import { useState, type ReactNode, type Ref } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { FlatList, Platform, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { addMonths, formatDay, fromMinutes } from '@/lib/time';
import { color, radius, space, type } from '@/theme';

import { MonthGrid, MonthHead } from './MonthGrid';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { T } from './Text';

export function FieldFrame({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6, marginBottom: space.lg }}>
      <T v="label" c="muted">{label}</T>
      {children}
      {error ? <T v="small" c="burgundyText" accessibilityLiveRegion="polite">{error}</T> : hint ? <T v="small" c="faint">{hint}</T> : null}
    </View>
  );
}

type InputProps = TextInputProps & { label: string; hint?: string; error?: string; ref?: Ref<TextInputInstance> };
export function Input({ label, hint, error, secureTextEntry, multiline, style, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const Icon = hidden ? Eye : EyeOff;
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      <View style={[s.box, focused && s.focused, !!error && s.wrong]}>
        <TextInput
          accessibilityLabel={label} accessibilityHint={error ?? hint} placeholderTextColor={color.faint} selectionColor={color.gold} cursorColor={color.gold}
          keyboardAppearance="dark" maxFontSizeMultiplier={1.6} multiline={multiline} {...rest} secureTextEntry={secureTextEntry && hidden}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }} onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          style={[s.input, multiline && { minHeight: 96, paddingTop: 14, textAlignVertical: 'top' }, style]}
        />
        {secureTextEntry && (
          <Press onPress={() => setHidden(!hidden)} accessibilityLabel={hidden ? 'Afficher le mot de passe' : 'Masquer le mot de passe'} style={s.eye}><Icon size={20} color={color.muted} /></Press>
        )}
      </View>
    </FieldFrame>
  );
}

/** An Input wired to react-hook-form. */
export function FormInput<F extends FieldValues>({ control, name, ...rest }: InputProps & { control: Control<F, any, any>; name: FieldPath<F> }) {
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <Input {...rest} ref={field.ref as never} value={field.value ?? ''} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} />
    )} />
  );
}

function PickerBox({ text, placeholder, onPress, label }: { text?: string; placeholder: string; onPress: () => void; label: string }) {
  return (
    <Press onPress={onPress} accessibilityLabel={`${label}: ${text ?? placeholder}`} style={[s.box, { paddingRight: space.md }]}>
      <T c={text ? 'white' : 'faint'} numberOfLines={1} style={{ flex: 1, paddingHorizontal: space.lg }}>{text ?? placeholder}</T>
      <ChevronDown size={18} color={color.muted} />
    </Press>
  );
}

export function Select<V extends string | number>({ label, title, value, options, onChange, placeholder = 'Choisir', hint, error, bare }: {
  label: string; title?: string; value: V | null | undefined; options: { value: V; label: string; sub?: string }[]; onChange: (v: V) => void;
  placeholder?: string; hint?: string; error?: string; bare?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const index = options.findIndex((o) => o.value === value);
  const box = <PickerBox text={options[index]?.label} placeholder={placeholder} onPress={() => setOpen(true)} label={label} />;
  return (
    <>
      {bare ? <View style={{ flex: 1 }}>{box}</View> : <FieldFrame label={label} hint={hint} error={error}>{box}</FieldFrame>}
      <Sheet open={open} onClose={() => setOpen(false)} title={title ?? label}>
        <FlatList data={options} keyExtractor={(o) => String(o.value)} style={{ flexGrow: 0 }}
          getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })} initialScrollIndex={index > 4 ? index - 2 : 0}
          renderItem={({ item }) => (
            <Press onPress={() => { onChange(item.value); setOpen(false); }} accessibilityState={{ selected: item.value === value }} style={s.option}>
              <View style={{ flex: 1 }}><T v={item.value === value ? 'strong' : 'body'} numberOfLines={1}>{item.label}</T>{item.sub && <T v="small" c="muted" numberOfLines={1}>{item.sub}</T>}</View>
              {item.value === value && <Check size={20} color={color.gold} />}
            </Press>
          )} />
      </Sheet>
    </>
  );
}
const ROW = 58;

const TIMES = Array.from({ length: 96 }, (_, i) => ({ value: fromMinutes(i * 15), label: fromMinutes(i * 15) }));
export const TimeSelect = ({ label, value, onChange, bare = true }: { label: string; value: string; onChange: (v: string) => void; bare?: boolean }) =>
  <Select label={label} value={value.slice(0, 5)} options={TIMES} onChange={onChange} bare={bare} />;

export function DateSelect({ label, value, onChange, min, clearable, placeholder = 'Choisir une date', error }: {
  label: string; value: string | null; onChange: (v: string | null) => void; min?: string; clearable?: string; placeholder?: string; error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value ?? min ?? new Date().toISOString().slice(0, 10));
  return (
    <FieldFrame label={label} error={error}>
      <PickerBox label={label} placeholder={placeholder} text={value ? formatDay(value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : undefined} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <MonthHead month={month} onMove={(n) => setMonth(addMonths(month, n))} />
        <MonthGrid month={month} selected={value} min={min} onPick={(d) => { onChange(d); setOpen(false); }} />
        {clearable && <Press onPress={() => { onChange(null); setOpen(false); }} style={s.option}><T c="gold">{clearable}</T></Press>}
      </Sheet>
    </FieldFrame>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: color.surface },
  focused: { borderColor: color.gold },
  wrong: { borderColor: color.burgundyText },
  input: { ...type.body, lineHeight: undefined, flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: space.lg, color: color.white, ...(Platform.OS === 'web' && { outlineStyle: 'none' as never }) },
  eye: { width: 48, height: 50, alignItems: 'center', justifyContent: 'center' },
  option: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.line },
});
