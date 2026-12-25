import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarPlus, Mail, Phone } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Avatar, Chip, Load, Row, Section, Wrap } from '@/components/bits';
import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { Select } from '@/components/fields';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/Text';
import { barbersQuery, customerQuery, useSetRole, useShop } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { ROLES } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { dayOf, formatDay, timeOf } from '@/lib/time';
import type { Customer, Role } from '@/lib/types';
import { space } from '@/theme';

export default function CustomerRecord() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tz, currency } = useShop();
  const query = useQuery(customerQuery(id));
  const [access, setAccess] = useState(false);
  return (
    <Screen back>
      <Load query={query}>
        {({ customer: c, visits }) => (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
              <Avatar name={c.full_name} size={76} />
              <View style={{ flex: 1 }}><T v="title">{c.full_name || 'No name yet'}</T><T c="muted">Joined {formatDay(dayOf(c.created_at, tz), { day: 'numeric', month: 'long', year: 'numeric' })}</T></View>
            </View>
            <View style={{ flexDirection: 'row', marginTop: space.xl }}>
              {[['Visits', c.visits], ['Spent', formatMoney(c.spent_cents, currency)], ['No-shows', c.no_shows]].map(([k, v]) => (
                <View key={k} style={{ flex: 1 }}><T v="small" c="muted">{k}</T><T v="title">{v}</T></View>
              ))}
            </View>
            <Button title="Book for this customer" icon={CalendarPlus} onPress={() => router.push({ pathname: '/manage/new-booking', params: { customer: c.id } })} style={{ marginTop: space.xl, marginBottom: space.md }} />
            {c.phone && <Row icon={Phone} title={c.phone} sub="Call" onPress={() => void Linking.openURL(`tel:${c.phone!.replace(/[^+\d]/g, '')}`)} />}
            <Row icon={Mail} title={c.email} sub="Write an email" onPress={() => void Linking.openURL(`mailto:${c.email}`)} />
            <Section title="Access">
              <Row title={ROLES[c.role]} sub={{ customer: 'Books and manages their own visits', barber: 'Sees their own calendar and takes payments', admin: 'Runs the whole shop' }[c.role]} onPress={() => setAccess(true)} />
            </Section>
            <Section title="Visits">
              {visits.length ? visits.map((a) => (
                <Row key={a.id} title={a.service_name} right={formatMoney(a.total_cents, currency)} onPress={() => router.push(`/manage/booking/${a.id}`)}
                  sub={`${formatDay(dayOf(a.starts_at, tz), { day: 'numeric', month: 'short', year: 'numeric' })} at ${timeOf(a.starts_at, tz)}, ${a.barber_name}${a.status === 'completed' ? '' : `, ${a.status.replace('_', '-')}`}`} />
              )) : <T c="muted">No bookings yet.</T>}
            </Section>
            <Sheet open={access} onClose={() => setAccess(false)} title="Change access">
              {access && <AccessForm customer={c} onDone={() => setAccess(false)} />}
            </Sheet>
          </>
        )}
      </Load>
    </Screen>
  );
}

function AccessForm({ customer, onDone }: { customer: Customer; onDone: () => void }) {
  const barbers = useQuery(barbersQuery).data ?? [];
  const setRole = useSetRole();
  const toast = useToast();
  const [role, pick] = useState<Role>(customer.role);
  const [barber, setBarber] = useState<string | null>(customer.barber_id);
  return (
    <View>
      <Wrap style={{ marginBottom: space.xl }}>{(Object.keys(ROLES) as Role[]).map((r) => <Chip key={r} label={ROLES[r]} on={r === role} onPress={() => pick(r)} />)}</Wrap>
      {role !== 'customer' && (
        <Select label="Barber profile" hint={role === 'admin' ? 'Only if they also cut hair.' : 'Whose calendar this account opens.'} value={barber} onChange={(v) => setBarber(v || null)}
          options={[...(role === 'admin' ? [{ value: '', label: 'None' }] : []), ...barbers.map((b) => ({ value: b.id, label: b.name, sub: b.title }))]} />
      )}
      <Button title="Save access" busy={setRole.isPending} disabled={role === 'barber' && !barber}
        onPress={() => setRole.mutate({ user: customer.id, role, barber: role === 'customer' ? undefined : barber ?? undefined }, { onSuccess: () => { toast('Access changed.'); onDone(); }, onError: (e) => { toast(errorText(e)); onDone(); } })} />
    </View>
  );
}
