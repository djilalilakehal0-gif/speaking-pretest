import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { Load, Section, Segmented, Wrap, Chip } from '@/components/bits';
import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { Input, Select } from '@/components/fields';
import { Screen } from '@/components/Screen';
import { TimePicker } from '@/components/TimePicker';
import { barbersQuery, customerQuery, servicesQuery, useShop, useStaffBook } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { optionalPhone } from '@/lib/forms';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { formatDuration, whenInText } from '@/lib/time';
import type { Category } from '@/lib/types';
import { space } from '@/theme';

/** Bookings taken at the desk or on the phone. No minimum notice applies here. */
export default function NewBooking() {
  const { customer: customerId } = useLocalSearchParams<{ customer?: string }>();
  const { tz, currency } = useShop();
  const { isAdmin, profile } = useSession();
  const services = useQuery(servicesQuery);
  const barbers = useQuery(barbersQuery).data?.filter((b) => b.active && (isAdmin || b.id === profile?.barber_id)) ?? [];
  const customer = useQuery({ ...customerQuery(customerId ?? ''), enabled: !!customerId && isAdmin }).data?.customer;
  const book = useStaffBook();
  const toast = useToast();
  const [category, setCategory] = useState<Category>('men');
  const [service, setService] = useState<string>();
  const [picked, setBarber] = useState<string>();
  const [at, setAt] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const pickTime = useCallback((t: string | null) => setAt(t), []);

  const able = barbers.filter((b) => service && b.serviceIds.includes(service));
  const barber = able.find((b) => b.id === picked)?.id ?? able[0]?.id;
  const phoneCheck = optionalPhone.safeParse(phone);
  const nameError = !customer && name.trim().length === 0 ? 'Enter the customer’s name.' : undefined;
  const phoneError = phoneCheck.success ? undefined : phoneCheck.error.issues[0].message;

  const save = () => {
    setTried(true);
    if (!service || !barber || !at || nameError || phoneError) return;
    book.mutate({ p_service: service, p_barber: barber, p_starts_at: at, p_guest_name: name, p_guest_phone: phone, p_note: note, p_customer: customer?.id }, {
      onSuccess: (a) => { toast(`Booked for ${whenInText(a.starts_at, tz)}.`); router.replace(`/manage/booking/${a.id}`); },
      onError: (e) => { toast(errorText(e)); setAt(null); },
    });
  };

  return (
    <Screen back title="New booking" footer={<Button title={at ? `Book ${whenInText(at, tz)}` : 'Choose a time'} onPress={save} disabled={!at} busy={book.isPending} />}>
      {customer ? <Input label="Customer" value={customer.full_name || customer.email} editable={false} /> : (
        <>
          <Input label="Customer’s name" value={name} onChangeText={setName} autoCapitalize="words" maxLength={80} error={tried ? nameError : undefined} />
          <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" hint="Optional." error={tried ? phoneError : undefined} />
        </>
      )}
      <Segmented label="Menu" value={category} onChange={(c) => { setCategory(c); setService(undefined); setAt(null); }} options={[{ value: 'men', label: 'Men' }, { value: 'children', label: 'Children' }]} />
      <Load query={services}>
        {(all) => (
          <Section title="Service" style={{ marginTop: space.xl }}>
            <Select label="Service" bare value={service} onChange={(v) => { setService(v); setAt(null); }}
              options={all.filter((v) => v.active && v.category === category).map((v) => ({ value: v.id, label: v.name, sub: `${formatMoney(v.price_cents, currency)}, ${formatDuration(v.duration_minutes)}` }))} />
          </Section>
        )}
      </Load>
      {service && (
        <>
          {able.length > 1 && (
            <Section title="Barber"><Wrap>{able.map((b) => <Chip key={b.id} label={b.name} on={b.id === barber} onPress={() => { setBarber(b.id); setAt(null); }} />)}</Wrap></Section>
          )}
          <Section title="Time"><TimePicker key={`${service}${barber}`} service={service} barber={barber} staff value={at} onChange={pickTime} /></Section>
          <Section title="Note"><Input label="For the barber" value={note} onChangeText={setNote} multiline maxLength={500} /></Section>
        </>
      )}
    </Screen>
  );
}
