import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Chip, Wrap } from '@/components/bits';
import { BookingHeader } from '@/components/BookingHeader';
import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { TimePicker } from '@/components/TimePicker';
import { appointmentQuery, barbersQuery, servicesQuery, useReschedule, useShop } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { formatDuration, formatWhen, whenInText } from '@/lib/time';
import { space } from '@/theme';

/** Picks a time for a new booking, or a new time for an existing one (`appointment`). */
export default function ChooseTime() {
  const { service: serviceId, barber, promo, appointment, from } = useLocalSearchParams<{ service: string; barber?: string; promo?: string; appointment?: string; from?: 'desk' }>();
  const { tz } = useShop();
  const toast = useToast();
  const service = useQuery(servicesQuery).data?.find((v) => v.id === serviceId);
  const barbers = useQuery(barbersQuery).data?.filter((b) => b.active && b.serviceIds.includes(serviceId)) ?? [];
  const old = useQuery({ ...appointmentQuery(appointment ?? ''), enabled: !!appointment }).data;
  const [at, setAt] = useState<string | null>(null);
  const move = useReschedule();
  const chosen = barbers.find((b) => b.id === barber);

  const next = () => {
    if (!at) return;
    if (!appointment) return router.push({ pathname: '/book/review', params: { service: serviceId, barber, at, promo } });
    move.mutate({ p_appointment: appointment, p_starts_at: at, p_barber: barber }, {
      onSuccess: (a) => {
        toast(`Rendez-vous déplacé : ${whenInText(a.starts_at, tz)}.`);
        router.dismissTo(from === 'desk' ? `/manage/booking/${appointment}` : `/booking/${appointment}`);
      },
      onError: (e) => { setAt(null); toast(errorText(e)); },
    });
  };

  return (
    <Screen footer={
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <View style={{ flex: 1 }}>
          <T v="strong">{at ? formatWhen(at, tz) : 'Choisissez une heure'}</T>
          <T v="small" c="muted">{service ? formatDuration(service.duration_minutes) : ' '}</T>
        </View>
        <Button title={appointment ? 'Déplacer le rendez-vous' : 'Continuer'} onPress={next} disabled={!at} busy={move.isPending} />
      </View>
    }>
      <BookingHeader step={2} title={appointment ? 'Choisissez un nouveau créneau' : 'Quand venez-vous ?'} category={service?.category}
        sub={old ? `Actuellement ${whenInText(old.starts_at, tz)} avec ${old.barber_name}` : [service?.name, chosen ? `avec ${chosen.name}` : 'avec le premier barbier libre'].filter(Boolean).join(' ')} />
      {barbers.length > 1 && (
        <Wrap style={{ marginBottom: space.xl }}>
          <Chip label="Peu importe" on={!barber} onPress={() => { router.setParams({ barber: undefined }); setAt(null); }} />
          {barbers.map((b) => <Chip key={b.id} label={b.name.split(' ')[0]} on={b.id === barber} onPress={() => { router.setParams({ barber: b.id }); setAt(null); }} />)}
        </Wrap>
      )}
      <TimePicker key={barber ?? 'any'} service={serviceId} barber={barber} appointment={appointment} staff={from === 'desk'} value={at} onChange={setAt} />
    </Screen>
  );
}
