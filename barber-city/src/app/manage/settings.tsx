import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Load, Row, Section, Toggle } from '@/components/bits';
import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { DateSelect, Input, Select, TimeSelect } from '@/components/fields';
import { Press } from '@/components/Press';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/Text';
import { closuresQuery, hoursQuery, shopQuery, useAddClosure, useDeleteClosure, useSaveHours, useSaveShop, useShop } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { formatDay, formatDuration, today, toMinutes, WEEK_ORDER, WEEKDAYS } from '@/lib/time';
import type { BusinessHours, Shop } from '@/lib/types';
import { color, space } from '@/theme';

const hours = (n: number) => (n === 0 ? 'Any time before it starts' : n % 24 === 0 ? `${n / 24} ${n === 24 ? 'day' : 'days'} before` : `${n} ${n === 1 ? 'hour' : 'hours'} before`);
const pick = <V extends number>(values: V[], label: (v: V) => string) => values.map((v) => ({ value: v, label: label(v) }));
const supported = (key: 'currency' | 'timeZone', fallback: string[]): string[] => {
  // Hermes doesn't list these on every platform; the short list covers those.
  try { return (Intl as unknown as { supportedValuesOf(k: string): string[] }).supportedValuesOf(key); } catch { return fallback; }
};
const CURRENCIES = supported('currency', ['AED', 'CAD', 'CHF', 'DZD', 'EGP', 'EUR', 'GBP', 'MAD', 'QAR', 'SAR', 'TND', 'TRY', 'USD']);
const ZONES = supported('timeZone', ['Africa/Algiers', 'Africa/Cairo', 'Africa/Casablanca', 'Africa/Tunis', 'America/Los_Angeles', 'America/New_York', 'Asia/Dubai', 'Asia/Riyadh', 'Europe/Istanbul', 'Europe/London', 'Europe/Madrid', 'Europe/Paris', 'Europe/Rome']);

export default function Settings() {
  const shop = useQuery(shopQuery);
  const week = useQuery(hoursQuery);
  return (
    <Screen back title="Shop settings">
      <Load query={shop}>{(v) => <ShopForm shop={v} />}</Load>
      <Section title="Opening hours"><Load query={week}>{(rows) => <HoursForm rows={rows} />}</Load></Section>
      <Closures />
    </Screen>
  );
}

function ShopForm({ shop }: { shop: Shop }) {
  const save = useSaveShop();
  const toast = useToast();
  const [v, setV] = useState(shop);
  const set = (values: Partial<Shop>) => setV({ ...v, ...values });
  const nameError = v.name.trim() ? undefined : 'Enter the shop’s name.';
  const submit = () => save.mutate({ ...v, name: v.name.trim(), address: v.address?.trim() || null, phone: v.phone?.trim() || null }, {
    onSuccess: () => toast('Settings saved.'), onError: (e) => toast(errorText(e)),
  });
  return (
    <>
      <Input label="Shop name" value={v.name} onChangeText={(name) => set({ name })} maxLength={80} error={nameError} />
      <Input label="Address" value={v.address ?? ''} onChangeText={(address) => set({ address })} hint="Customers can open it in maps." maxLength={200} />
      <Input label="Phone" value={v.phone ?? ''} onChangeText={(phone) => set({ phone })} keyboardType="phone-pad" hint="Shown when it’s too late to change a booking in the app." maxLength={24} />
      <Select label="Currency" value={v.currency} onChange={(currency) => set({ currency })} options={CURRENCIES.map((c) => ({ value: c, label: c }))} hint="Changes the symbol only. Prices keep their numbers." />
      <Select label="Time zone" value={v.timezone} onChange={(timezone) => set({ timezone })} options={[...new Set([v.timezone, ...ZONES])].sort().map((z) => ({ value: z, label: z.replace(/_/g, ' ') }))} hint="Every time in the app follows the shop’s clock." />
      <Section title="Booking rules">
        <Select label="Offer times every" value={v.slot_minutes} onChange={(slot_minutes) => set({ slot_minutes })} options={pick([5, 10, 15, 20, 30, 60], formatDuration)} />
        <Select label="Book at least" value={v.min_notice_minutes} onChange={(min_notice_minutes) => set({ min_notice_minutes })} options={pick([...new Set([0, 15, 30, 60, 120, 240, 720, 1440, 2880, v.min_notice_minutes])].sort((a, b) => a - b), (n) => (n ? `${n >= 1440 ? hours(n / 60) : `${formatDuration(n)} ahead`}` : 'Right up to the minute'))} />
        <Select label="Book up to" value={v.max_advance_days} onChange={(max_advance_days) => set({ max_advance_days })} options={pick([...new Set([7, 14, 30, 45, 60, 90, 180, v.max_advance_days])].sort((a, b) => a - b), (n) => `${n} days ahead`)} />
        <Select label="Customers can change or cancel until" value={v.cancel_window_hours} onChange={(cancel_window_hours) => set({ cancel_window_hours })} options={pick([...new Set([0, 1, 2, 4, 6, 12, 24, 48, v.cancel_window_hours])].sort((a, b) => a - b), hours)} />
        <Select label="Send reminders" value={v.reminder_hours} onChange={(reminder_hours) => set({ reminder_hours })} options={pick([...new Set([1, 2, 4, 12, 24, 48, v.reminder_hours])].sort((a, b) => a - b), hours)} />
        <Select label="Open bookings per customer" value={v.max_active_bookings} onChange={(max_active_bookings) => set({ max_active_bookings })} options={pick(Array.from({ length: 20 }, (_, i) => i + 1), String)} />
      </Section>
      <Button title="Save settings" onPress={submit} busy={save.isPending} disabled={!!nameError} />
    </>
  );
}

function HoursForm({ rows }: { rows: BusinessHours[] }) {
  const save = useSaveHours();
  const toast = useToast();
  const [week, setWeek] = useState(() => rows.map((r) => ({ ...r, opens: r.opens.slice(0, 5), closes: r.closes.slice(0, 5) })));
  const set = (weekday: number, values: Partial<BusinessHours>) => setWeek(week.map((r) => (r.weekday === weekday ? { ...r, ...values } : r)));
  const bad = (r: BusinessHours) => toMinutes(r.closes) <= toMinutes(r.opens);
  return (
    <>
      {WEEK_ORDER.map((d) => {
        const r = week.find((x) => x.weekday === d)!;
        return (
          <View key={d} style={{ marginBottom: space.xs }}>
            <Toggle label={WEEKDAYS[d]} hint={r.closed ? 'Closed' : undefined} value={!r.closed} onChange={(on) => set(d, { closed: !on })} />
            {!r.closed && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md }}>
                <TimeSelect label={`${WEEKDAYS[d]} opens`} value={r.opens} onChange={(opens) => set(d, { opens })} /><T c="muted">to</T>
                <TimeSelect label={`${WEEKDAYS[d]} closes`} value={r.closes} onChange={(closes) => set(d, { closes })} />
              </View>
            )}
            {bad(r) && <T v="small" c="burgundyText">Closing time must come after opening time.</T>}
          </View>
        );
      })}
      <Button title="Save opening hours" busy={save.isPending} disabled={week.some(bad)} style={{ marginTop: space.lg }}
        onPress={() => save.mutate(week, { onSuccess: () => toast('Opening hours saved.'), onError: (e) => toast(errorText(e)) })} />
    </>
  );
}

function Closures() {
  const { tz } = useShop();
  const list = useQuery(closuresQuery);
  const add = useAddClosure(tz);
  const remove = useDeleteClosure();
  const toast = useToast();
  const now = today(tz);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(now);
  const [to, setTo] = useState(now);
  const [reason, setReason] = useState('');
  const upcoming = list.data?.filter((c) => c.ends_on >= now) ?? [];
  const submit = () => add.mutate({ starts_on: from, ends_on: to, reason: reason.trim() || null }, {
    onSuccess: (n) => { setOpen(false); setReason(''); toast(n ? `Closure added. ${n} ${n === 1 ? 'booking falls' : 'bookings fall'} inside it and still ${n === 1 ? 'needs' : 'need'} moving.` : 'Closure added.'); },
    onError: (e) => toast(errorText(e)),
  });
  return (
    <Section title="Closures" action={<Button title="Add" kind="outline" compact onPress={() => setOpen(true)} />}>
      {upcoming.length ? upcoming.map((c) => (
        <Row key={c.id} title={c.starts_on === c.ends_on ? formatDay(c.starts_on) : `${formatDay(c.starts_on)} to ${formatDay(c.ends_on)}`} sub={c.reason ?? undefined}
          right={<Press accessibilityLabel="Remove closure" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} onPress={() => remove.mutate(c.id, { onError: (e) => toast(errorText(e)) })}><X size={20} color={color.muted} /></Press>} />
      )) : <T c="muted">None planned. Add holidays so no one can book them.</T>}
      <Sheet open={open} onClose={() => setOpen(false)} title="Add a closure">
        <DateSelect label="First day" value={from} min={now} onChange={(d) => { if (!d) return; setFrom(d); if (d > to) setTo(d); }} />
        <DateSelect label="Last day" value={to} min={from} onChange={(d) => { if (d) setTo(d); }} />
        <Input label="Reason" value={reason} onChangeText={setReason} hint="Optional. Customers see this." maxLength={120} />
        <Button title="Add closure" onPress={submit} busy={add.isPending} />
      </Sheet>
    </Section>
  );
}
