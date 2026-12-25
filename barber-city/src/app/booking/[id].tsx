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
    <Screen back title="Votre rendez-vous" onRefresh={() => void booking.refetch()} refreshing={booking.isRefetching}>
      <Load query={booking}>
        {(a) => {
          const deadline = new Date(+new Date(a.starts_at) - (shop?.cancel_window_hours ?? 0) * 36e5);
          const open = a.status === 'confirmed';
          const changeable = open && deadline > now;
          const drop = async () => {
            if (!(await confirm({ title: 'Annuler ce rendez-vous ?', body: `${a.service_name}, ${whenInText(a.starts_at, tz)}. Votre créneau sera proposé à d’autres clients.`, yes: 'Annuler le rendez-vous', no: 'Conserver', danger: true }))) return;
            cancel.mutate({ id: a.id }, { onSuccess: () => toast('Rendez-vous annulé.'), onError: (e) => toast(errorText(e)) });
          };
          return (
            <>
              <StatusTag status={a.status} />
              <T v="hero" style={{ marginTop: space.sm }}>{formatDay(dayOf(a.starts_at, tz), { weekday: 'long', day: 'numeric', month: 'long' })}</T>
              <T v="title" c="gold">{timeOf(a.starts_at, tz)} à {timeOf(a.ends_at, tz)}</T>
              <Panel style={{ marginTop: space.xl, paddingVertical: space.xs }}>
                <Row title={a.service_name} sub={a.child_name ? `Pour ${a.child_name}` : undefined} right={formatMoney(a.price_cents, currency)} />
                <Row title="Barbier" right={a.barber_name} />
                {a.discount_cents > 0 && <Row title="Réduction" right={`−${formatMoney(a.discount_cents, currency)}`} />}
                <Row title={a.paid_cents >= a.total_cents && a.total_cents > 0 ? 'Payé' : 'À payer au salon'} right={formatMoney(a.paid_cents >= a.total_cents ? a.total_cents : a.total_cents - a.paid_cents, currency)} />
                <Row title="Référence" right={a.reference} />
                {a.note && <Row title="Votre note" sub={a.note} />}
              </Panel>
              <View style={{ gap: space.sm, marginTop: space.xl }}>
                {changeable && (
                  <>
                    <Button title="Changer l’heure ou le barbier" onPress={() => router.push({ pathname: '/book/time', params: { service: a.service_id, barber: a.barber_id, appointment: a.id } })} />
                    <Button title="Annuler le rendez-vous" kind="danger" onPress={() => void drop()} busy={cancel.isPending} />
                    <T v="small" c="muted" center>Modification ou annulation possible avant : {whenInText(deadline.toISOString(), tz)}.</T>
                  </>
                )}
                {open && !changeable && (
                  <>
                    <T c="muted">Votre rendez-vous est trop proche pour être modifié dans l’application.{shop?.phone ? '' : ' Contactez le salon.'}</T>
                    {shop?.phone && <Button title={`Appeler le ${shop.phone}`} icon={Phone} kind="outline" onPress={() => void Linking.openURL(`tel:${shop.phone!.replace(/[^+\d]/g, '')}`)} />}
                  </>
                )}
                {!open && services?.some((v) => v.id === a.service_id && v.active) && (
                  <Button title="Réserver à nouveau" onPress={() => router.push({ pathname: '/book/time', params: { service: a.service_id, barber: a.barber_id } })} />
                )}
              </View>
            </>
          );
        }}
      </Load>
    </Screen>
  );
}
