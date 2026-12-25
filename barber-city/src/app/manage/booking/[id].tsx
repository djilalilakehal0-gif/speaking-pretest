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
import { dayOf, formatDay, formatWhen, timeOf } from '@/lib/time';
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
    <Screen back title="Booking" onRefresh={() => void booking.refetch()} refreshing={booking.isRefetching}>
      <Load query={booking}>
        {(a) => {
          const owed = a.total_cents - a.paid_cents;
          const phone = a.customer?.phone ?? a.guest_phone;
          const start = +new Date(a.starts_at);
          const mark = (status: Status, done: string) => setStatus.mutate({ id: a.id, status }, { onSuccess: () => toast(done), onError: (e) => toast(errorText(e)) });
          const drop = async () => {
            if (await confirm({ title: 'Cancel this booking?', body: a.customer ? 'The customer is told straight away.' : 'Let the customer know yourself: this booking was made at the desk.', yes: 'Cancel booking', no: 'Keep it', danger: true }))
              cancel.mutate({ id: a.id, reason: 'Cancelled by the shop' }, { onSuccess: () => toast('Booking cancelled.'), onError: (e) => toast(errorText(e)) });
          };
          return (
            <>
              <StatusTag status={a.status} />
              <T v="hero" style={{ marginTop: space.sm }}>{whoIs(a)}</T>
              <T v="section" c="gold">{formatDay(dayOf(a.starts_at, tz))}, {timeOf(a.starts_at, tz)} to {timeOf(a.ends_at, tz)}</T>

              <View style={{ gap: space.sm, marginTop: space.xl }}>
                {a.status === 'confirmed' && start <= now + 30 * 60000 && <Button title="Mark as completed" icon={Check} busy={setStatus.isPending} onPress={() => mark('completed', 'Marked as completed.')} />}
                {owed > 0 && (a.status === 'completed' || a.status === 'confirmed') && <Button title={`Take payment, ${money(owed)}`} kind={a.status === 'completed' ? 'gold' : 'outline'} onPress={() => setPaying('pay')} />}
                {phone && <Button title={`Call ${phone}`} icon={Phone} kind="outline" onPress={() => void Linking.openURL(`tel:${phone.replace(/[^+\d]/g, '')}`)} />}
              </View>

              <Panel style={{ marginTop: space.xl, paddingVertical: space.xs }}>
                <Row title={a.service_name} right={money(a.price_cents)} />
                <Row title="Barber" right={a.barber_name} />
                {a.discount_cents > 0 && <Row title="Discount" right={`−${money(a.discount_cents)}`} />}
                <Row title="Total" right={money(a.total_cents)} />
                <Row title="Paid" right={money(a.paid_cents)} />
                <Row title="Reference" right={a.reference} />
                {a.child && <Row title="Child" sub={a.child.notes ?? undefined} right={`Born ${a.child.birth_year}`} />}
                {a.note && <Row title="Customer’s note" sub={a.note} />}
                {a.cancel_reason && <Row title="Reason" sub={a.cancel_reason} />}
                {isAdmin && a.customer && <Row title="Customer record" sub="Visits, spending and contact" onPress={() => router.push(`/manage/customer/${a.customer!.id}`)} />}
              </Panel>

              {a.payments.length > 0 && (
                <Section title="Payments">
                  {a.payments.map((p) => <Row key={p.id} title={p.amount_cents < 0 ? 'Refund' : 'Payment'} sub={`${METHODS[p.method]}, ${formatWhen(p.paid_at, tz)}`} right={money(p.amount_cents)} />)}
                </Section>
              )}

              <View style={{ gap: space.sm, marginTop: space.xl }}>
                {a.status === 'confirmed' && (
                  <>
                    <Button title="Move booking" kind="outline" onPress={() => router.push({ pathname: '/book/time', params: { service: a.service_id, barber: a.barber_id, appointment: a.id, from: 'desk' } })} />
                    {start <= now && a.paid_cents === 0 && <Button title="Mark as no-show" icon={UserX} kind="outline" onPress={() => mark('no_show', 'Marked as a no-show.')} />}
                    <Button title="Cancel booking" kind="danger" busy={cancel.isPending} onPress={() => void drop()} />
                  </>
                )}
                {(a.status === 'completed' || a.status === 'no_show') && <Button title="Reopen booking" kind="plain" onPress={() => mark('confirmed', 'Booking reopened.')} />}
                {isAdmin && a.paid_cents > 0 && <Button title="Refund" kind="danger" onPress={() => setPaying('refund')} />}
              </View>

              <Sheet open={!!paying} onClose={() => setPaying(null)} title={paying === 'refund' ? 'Refund' : 'Take payment'}>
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
      <Input label={`Amount in ${currency}`} value={text} onChangeText={setText} keyboardType="decimal-pad" selectTextOnFocus
        error={valid ? undefined : `Enter an amount up to ${formatMoney(max, currency)}.`} />
      <T v="label" c="muted" style={{ marginBottom: 6 }}>{refund ? 'Give it back by' : 'Paid by'}</T>
      <Wrap style={{ marginBottom: space.xl }}>{(Object.keys(METHODS) as PaymentMethod[]).map((m) => <Chip key={m} label={METHODS[m]} on={m === method} onPress={() => setMethod(m)} />)}</Wrap>
      <Button title={refund ? 'Record refund' : 'Record payment'} disabled={!valid} busy={record.isPending}
        onPress={() => record.mutate({ id, cents: refund ? -cents! : cents!, method }, { onSuccess: () => { toast(refund ? 'Refund recorded.' : 'Payment recorded.'); onDone(); }, onError: (e) => { toast(errorText(e)); onDone(); } })} />
    </View>
  );
}
