import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Phone, UserX } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Chip, Load, Panel, Row, Section, StatusTag, Wrap } from '@/components/bits';
import { Button } from '@/components/Button';
import { useConfirm, useToast } from '@/components/feedback';
import { Input } from '@/components/fields';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/Text';
import { appointmentQuery, useCancel, useRecordPayment, useSetStatus, useShop, whoIs } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { METHODS } from '@/lib/labels';
import { formatMoney, moneyInput, parseMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { capitalize, dayOf, formatDay, formatWhen, timeOf } from '@/lib/time';
import { useNow } from '@/lib/use-now';
import type { PaymentMethod, Status } from '@/lib/types';
import { space } from '@/theme';

export default function ManageBooking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tz, currency } = useShop();
  const { isAdmin } = useSession();
  const booking = useQuery(appointmentQuery(id));
  const setStatus = useSetStatus();
  const cancel = useCancel();
  const confirm = useConfirm();
  const toast = useToast();
  const [paying, setPaying] = useState<'pay' | 'refund' | null>(null);
  const now = +useNow();
  const money = (n: number) => formatMoney(n, currency);

  return (
    <Screen back title="Rendez-vous" onRefresh={() => void booking.refetch()} refreshing={booking.isRefetching}>
      <Load query={booking}>
        {(a) => {
          const owed = a.total_cents - a.paid_cents;
          const phone = a.customer?.phone ?? a.guest_phone;
          const start = +new Date(a.starts_at);
          const mark = (status: Status, done: string) => setStatus.mutate({ id: a.id, status }, { onSuccess: () => toast(done), onError: (e) => toast(errorText(e)) });
          const drop = async () => {
            if (await confirm({ title: 'Annuler ce rendez-vous ?', body: a.customer ? 'Le client est prévenu immédiatement.' : 'Prévenez vous-même le client : ce rendez-vous a été pris au salon.', yes: 'Annuler le rendez-vous', no: 'Conserver', danger: true }))
              cancel.mutate({ id: a.id, reason: 'Annulé par le salon' }, { onSuccess: () => toast('Rendez-vous annulé.'), onError: (e) => toast(errorText(e)) });
          };
          return (
            <>
              <StatusTag status={a.status} />
              <T v="hero" style={{ marginTop: space.sm }}>{whoIs(a)}</T>
              <T v="section" c="gold">{capitalize(formatDay(dayOf(a.starts_at, tz)))}, {timeOf(a.starts_at, tz)} à {timeOf(a.ends_at, tz)}</T>

              <View style={{ gap: space.sm, marginTop: space.xl }}>
                {a.status === 'confirmed' && start <= now + 30 * 60000 && <Button title="Marquer comme terminé" icon={Check} busy={setStatus.isPending} onPress={() => mark('completed', 'Marqué comme terminé.')} />}
                {owed > 0 && (a.status === 'completed' || a.status === 'confirmed') && <Button title={`Encaisser ${money(owed)}`} kind={a.status === 'completed' ? 'gold' : 'outline'} onPress={() => setPaying('pay')} />}
                {phone && <Button title={`Appeler le ${phone}`} icon={Phone} kind="outline" onPress={() => void Linking.openURL(`tel:${phone.replace(/[^+\d]/g, '')}`)} />}
              </View>

              <Panel style={{ marginTop: space.xl, paddingVertical: space.xs }}>
                <Row title={a.service_name} right={money(a.price_cents)} />
                <Row title="Barbier" right={a.barber_name} />
                {a.discount_cents > 0 && <Row title="Réduction" right={`−${money(a.discount_cents)}`} />}
                <Row title="Total" right={money(a.total_cents)} />
                <Row title="Payé" right={money(a.paid_cents)} />
                <Row title="Référence" right={a.reference} />
                {a.child && <Row title="Enfant" sub={a.child.notes ?? undefined} right={`Année de naissance : ${a.child.birth_year}`} />}
                {a.note && <Row title="Note du client" sub={a.note} />}
                {a.cancel_reason && <Row title="Motif" sub={a.cancel_reason} />}
                {isAdmin && a.customer && <Row title="Fiche client" sub="Visites, dépenses et contact" onPress={() => router.push(`/manage/customer/${a.customer!.id}`)} />}
              </Panel>

              {a.payments.length > 0 && (
                <Section title="Paiements">
                  {a.payments.map((p) => <Row key={p.id} title={p.amount_cents < 0 ? 'Rembourser' : 'Paiement'} sub={`${METHODS[p.method]}, ${formatWhen(p.paid_at, tz)}`} right={money(p.amount_cents)} />)}
                </Section>
              )}

              <View style={{ gap: space.sm, marginTop: space.xl }}>
                {a.status === 'confirmed' && (
                  <>
                    <Button title="Déplacer le rendez-vous" kind="outline" onPress={() => router.push({ pathname: '/book/time', params: { service: a.service_id, barber: a.barber_id, appointment: a.id, from: 'desk' } })} />
                    {start <= now && a.paid_cents === 0 && <Button title="Marquer comme absent" icon={UserX} kind="outline" onPress={() => mark('no_show', 'Marqué comme absent.')} />}
                    <Button title="Annuler le rendez-vous" kind="danger" busy={cancel.isPending} onPress={() => void drop()} />
                  </>
                )}
                {(a.status === 'completed' || a.status === 'no_show') && <Button title="Rouvrir le rendez-vous" kind="plain" onPress={() => mark('confirmed', 'Rendez-vous rouvert.')} />}
                {isAdmin && a.paid_cents > 0 && <Button title="Rembourser" kind="danger" onPress={() => setPaying('refund')} />}
              </View>

              <Sheet open={!!paying} onClose={() => setPaying(null)} title={paying === 'refund' ? 'Rembourser' : 'Encaisser'}>
                {paying && <PaymentForm key={paying} id={a.id} refund={paying === 'refund'} max={paying === 'refund' ? a.paid_cents : owed} onDone={() => setPaying(null)} />}
              </Sheet>
            </>
          );
        }}
      </Load>
    </Screen>
  );
}

function PaymentForm({ id, refund, max, onDone }: { id: string; refund: boolean; max: number; onDone: () => void }) {
  const { currency } = useShop();
  const record = useRecordPayment();
  const toast = useToast();
  const [text, setText] = useState(moneyInput(max));
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const cents = parseMoney(text);
  const valid = cents !== null && cents > 0 && cents <= max;
  return (
    <View>
      <Input label={`Montant en ${currency}`} value={text} onChangeText={setText} keyboardType="decimal-pad" selectTextOnFocus
        error={valid ? undefined : `Saisissez un montant de ${formatMoney(max, currency)} maximum.`} />
      <T v="label" c="muted" style={{ marginBottom: 6 }}>{refund ? 'Rembourser par' : 'Payé par'}</T>
      <Wrap style={{ marginBottom: space.xl }}>{(Object.keys(METHODS) as PaymentMethod[]).map((m) => <Chip key={m} label={METHODS[m]} on={m === method} onPress={() => setMethod(m)} />)}</Wrap>
      <Button title={refund ? 'Enregistrer le remboursement' : 'Enregistrer le paiement'} disabled={!valid} busy={record.isPending}
        onPress={() => record.mutate({ id, cents: refund ? -cents! : cents!, method }, { onSuccess: () => { toast(refund ? 'Remboursement enregistré.' : 'Paiement enregistré.'); onDone(); }, onError: (e) => { toast(errorText(e)); onDone(); } })} />
    </View>
  );
}
