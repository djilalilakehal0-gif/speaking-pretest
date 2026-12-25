import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Phone } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { Load, Panel, Row, StatusTag } from '@/components/bits';
import { Button } from '@/components/Button';
import { useConfirm, useToast } from '@/components/feedback';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { appointmentQuery, servicesQuery, useCancel, useShop } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { dayOf, formatDay, timeOf, whenInText } from '@/lib/time';
import { useNow } from '@/lib/use-now';
import { space } from '@/theme';

export default function Booking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop, tz, currency } = useShop();
  const booking = useQuery(appointmentQuery(id));
  const services = useQuery(servicesQuery).data;
  const cancel = useCancel();
  const confirm = useConfirm();
  const toast = useToast();
  const now = useNow();

  return (
    <Screen back title="Your booking" onRefresh={() => void booking.refetch()} refreshing={booking.isRefetching}>
      <Load query={booking}>
        {(a) => {
          const deadline = new Date(+new Date(a.starts_at) - (shop?.cancel_window_hours ?? 0) * 36e5);
          const open = a.status === 'confirmed';
          const changeable = open && deadline > now;
          const drop = async () => {
            if (!(await confirm({ title: 'Cancel this booking?', body: `${a.service_name}, ${whenInText(a.starts_at, tz)}. Your time goes back to other customers.`, yes: 'Cancel booking', no: 'Keep it', danger: true }))) return;
            cancel.mutate({ id: a.id }, { onSuccess: () => toast('Booking cancelled.'), onError: (e) => toast(errorText(e)) });
          };
          return (
            <>
              <StatusTag status={a.status} />
              <T v="hero" style={{ marginTop: space.sm }}>{formatDay(dayOf(a.starts_at, tz), { weekday: 'long', day: 'numeric', month: 'long' })}</T>
              <T v="title" c="gold">{timeOf(a.starts_at, tz)} to {timeOf(a.ends_at, tz)}</T>
              <Panel style={{ marginTop: space.xl, paddingVertical: space.xs }}>
                <Row title={a.service_name} sub={a.child_name ? `For ${a.child_name}` : undefined} right={formatMoney(a.price_cents, currency)} />
                <Row title="Barber" right={a.barber_name} />
                {a.discount_cents > 0 && <Row title="Discount" right={`−${formatMoney(a.discount_cents, currency)}`} />}
                <Row title={a.paid_cents >= a.total_cents && a.total_cents > 0 ? 'Paid' : 'To pay at the shop'} right={formatMoney(a.paid_cents >= a.total_cents ? a.total_cents : a.total_cents - a.paid_cents, currency)} />
                <Row title="Reference" right={a.reference} />
                {a.note && <Row title="Your note" sub={a.note} />}
              </Panel>
              <View style={{ gap: space.sm, marginTop: space.xl }}>
                {changeable && (
                  <>
                    <Button title="Change time or barber" onPress={() => router.push({ pathname: '/book/time', params: { service: a.service_id, barber: a.barber_id, appointment: a.id } })} />
                    <Button title="Cancel booking" kind="danger" onPress={() => void drop()} busy={cancel.isPending} />
                    <T v="small" c="muted" center>You can change or cancel until {whenInText(deadline.toISOString(), tz)}.</T>
                  </>
                )}
                {open && !changeable && (
                  <>
                    <T c="muted">It’s too close to your appointment to change it in the app.{shop?.phone ? '' : ' Get in touch with the shop.'}</T>
                    {shop?.phone && <Button title={`Call ${shop.phone}`} icon={Phone} kind="outline" onPress={() => void Linking.openURL(`tel:${shop.phone!.replace(/[^+\d]/g, '')}`)} />}
                  </>
                )}
                {!open && services?.some((v) => v.id === a.service_id && v.active) && (
                  <Button title="Book this again" onPress={() => router.push({ pathname: '/book/time', params: { service: a.service_id, barber: a.barber_id } })} />
                )}
              </View>
            </>
          );
        }}
      </Load>
    </Screen>
  );
}
