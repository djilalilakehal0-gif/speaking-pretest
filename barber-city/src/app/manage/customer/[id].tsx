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
import { STATUSES, ROLES } from '@/lib/labels';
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
              <View style={{ flex: 1 }}><T v="title">{c.full_name || 'Sans nom'}</T><T c="muted">Inscription : {formatDay(dayOf(c.created_at, tz), { day: 'numeric', month: 'long', year: 'numeric' })}</T></View>
            </View>
            <View style={{ flexDirection: 'row', marginTop: space.xl }}>
              {[['Visites', c.visits], ['Dépensé', formatMoney(c.spent_cents, currency)], ['Absences', c.no_shows]].map(([k, v]) => (
                <View key={k} style={{ flex: 1 }}><T v="small" c="muted">{k}</T><T v="title">{v}</T></View>
              ))}
            </View>
            <Button title="Réserver pour ce client" icon={CalendarPlus} onPress={() => router.push({ pathname: '/manage/new-booking', params: { customer: c.id } })} style={{ marginTop: space.xl, marginBottom: space.md }} />
            {c.phone && <Row icon={Phone} title={c.phone} sub="Appeler" onPress={() => void Linking.openURL(`tel:${c.phone!.replace(/[^+\d]/g, '')}`)} />}
            <Row icon={Mail} title={c.email} sub="Écrire un e-mail" onPress={() => void Linking.openURL(`mailto:${c.email}`)} />
            <Section title="Accès">
              <Row title={ROLES[c.role]} sub={{ customer: 'Réserve et gère ses propres rendez-vous', barber: 'Voit son agenda et encaisse les paiements', admin: 'Gère tout le salon' }[c.role]} onPress={() => setAccess(true)} />
            </Section>
            <Section title="Visites">
              {visits.length ? visits.map((a) => (
                <Row key={a.id} title={a.service_name} right={formatMoney(a.total_cents, currency)} onPress={() => router.push(`/manage/booking/${a.id}`)}
                  sub={`${formatDay(dayOf(a.starts_at, tz), { day: 'numeric', month: 'short', year: 'numeric' })} à ${timeOf(a.starts_at, tz)}, ${a.barber_name}${a.status === 'completed' ? '' : `, ${STATUSES[a.status].toLowerCase()}`}`} />
              )) : <T c="muted">Aucun rendez-vous pour l’instant.</T>}
            </Section>
            <Sheet open={access} onClose={() => setAccess(false)} title="Modifier l’accès">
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
        <Select label="Fiche barbier" hint={role === 'admin' ? 'Seulement s’il coiffe aussi.' : 'L’agenda que ce compte ouvrira.'} value={barber} onChange={(v) => setBarber(v || null)}
          options={[...(role === 'admin' ? [{ value: '', label: 'Aucune' }] : []), ...barbers.map((b) => ({ value: b.id, label: b.name, sub: b.title }))]} />
      )}
      <Button title="Enregistrer l’accès" busy={setRole.isPending} disabled={role === 'barber' && !barber}
        onPress={() => setRole.mutate({ user: customer.id, role, barber: role === 'customer' ? undefined : barber ?? undefined }, { onSuccess: () => { toast('Accès modifié.'); onDone(); }, onError: (e) => { toast(errorText(e)); onDone(); } })} />
    </View>
  );
}
