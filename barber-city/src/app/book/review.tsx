import { useQuery } from '@tanstack/react-query';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip, Empty, Loading, Section, Wrap } from '@/components/bits';
import { BookingHeader } from '@/components/BookingHeader';
import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { Input } from '@/components/fields';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { barbersQuery, servicesQuery, useBook, useChildren, useQuotePromotion, useShop } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { dayOf, formatDay, formatDuration, timeOf } from '@/lib/time';
import { color, radius, space } from '@/theme';

export default function Review() {
  const params = useLocalSearchParams<{ service: string; barber?: string; at: string; promo?: string }>();
  const { session } = useSession();
  const { shop, tz, currency } = useShop();
  const toast = useToast();
  const services = useQuery(servicesQuery);
  const service = services.data?.find((v) => v.id === params.service);
  const barber = useQuery(barbersQuery).data?.find((b) => b.id === params.barber);
  const children = useChildren();
  const quote = useQuotePromotion();
  const book = useBook();
  const [child, setChild] = useState<string | null>(null);
  const [childMissing, setChildMissing] = useState(false);
  const [code, setCode] = useState(params.promo ?? '');
  const [note, setNote] = useState('');

  const kids = service?.category === 'children';
  // An only child needs no choosing.
  const childId = child ?? (children.data?.length === 1 ? children.data[0].id : null);
  const discount = quote.data?.discount_cents ?? 0;

  // An offer tapped on the home screen is applied on arrival, once.
  const tried = useRef(false);
  const { mutate: check } = quote;
  useEffect(() => {
    if (tried.current || !params.promo || !service) return;
    tried.current = true;
    check({ code: params.promo, service: service.id });
  }, [params.promo, service, check]);

  if (Number.isNaN(Date.parse(params.at))) return <Redirect href={{ pathname: '/book/time', params: { service: params.service } }} />;
  if (!service) {
    return <Screen back>{services.isPending ? <Loading /> : <Empty title="Cette prestation a changé" body="Sélectionnez-la de nouveau dans la liste." action="Voir les prestations" onAction={() => router.dismissTo('/services')} />}</Screen>;
  }

  const confirm = () => {
    if (!session) {
      const query = Object.entries(params).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
      return router.push({ pathname: '/sign-in', params: { next: `/book/review?${query}` } });
    }
    if (kids && !childId) return setChildMissing(true);
    book.mutate(
      { p_service: service.id, p_starts_at: params.at, p_barber: params.barber, p_child: kids ? childId! : undefined, p_promo: quote.data?.code, p_note: note },
      {
        onSuccess: (a) => { router.dismissAll(); router.push({ pathname: '/book/done', params: { id: a.id } }); },
        onError: (e) => {
          toast(errorText(e));
          if (e.message === 'slot_taken') router.dismissTo({ pathname: '/book/time', params: { service: service.id, barber: params.barber, promo: params.promo } });
          else if (e.message.startsWith('promo_')) quote.reset();
        },
      },
    );
  };

  return (
    <Screen footer={
      <View style={{ gap: space.sm }}>
        <Button title={session ? 'Confirmer le rendez-vous' : 'Se connecter pour réserver'} onPress={confirm} busy={book.isPending} />
        <T v="small" c="muted" center>
          Paiement au salon. {shop && shop.cancel_window_hours > 0 ? `Modifiable gratuitement jusqu’à ${shop.cancel_window_hours} h avant.` : 'Modifiable gratuitement jusqu’au début.'}
        </T>
      </View>
    }>
      <BookingHeader step={3} title="Tout est bon ?" category={service.category} />
      <View style={s.ticket}>
        <T c="gold">{formatDay(dayOf(params.at, tz), { weekday: 'long', day: 'numeric', month: 'long' })}</T>
        <T v="hero" style={{ fontSize: 56, lineHeight: 62 }}>{timeOf(params.at, tz)}</T>
        <View style={s.tear} />
        <Line label={service.name} value={formatMoney(service.price_cents, currency)} />
        <T v="label" c="muted">{formatDuration(service.duration_minutes)} avec {barber?.name ?? 'le premier barbier libre'}</T>
        {discount > 0 && <Line label={`Code ${quote.data!.code}`} value={`−${formatMoney(discount, currency)}`} gold />}
        <View style={s.tear} />
        <Line label="À payer au salon" value={formatMoney(service.price_cents - discount, currency)} strong />
      </View>

      {kids && session && (
        <Section title="C’est pour qui ?">
          <Wrap>
            {children.data?.map((c) => <Chip key={c.id} label={c.name} on={c.id === childId} onPress={() => { setChild(c.id); setChildMissing(false); }} />)}
            <Chip label="Ajouter un enfant" icon={Plus} on={false} onPress={() => router.push('/children')} />
          </Wrap>
          {childMissing && !childId && <T v="small" c="burgundyText" accessibilityLiveRegion="assertive" style={{ marginTop: space.sm }}>Choisissez l’enfant concerné par cette coupe.</T>}
        </Section>
      )}

      <Section title="Options">
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Input label="Code promo" value={code} autoCapitalize="characters" autoCorrect={false} maxLength={20}
              onChangeText={(v) => { setCode(v); quote.reset(); }} error={quote.error ? errorText(quote.error) : undefined} hint={quote.data ? `${quote.data.title}. Code appliqué.` : undefined} />
          </View>
          <Button title="Appliquer" kind="outline" busy={quote.isPending} disabled={!code.trim() || !!quote.data} onPress={() => check({ code, service: service.id })} style={{ marginTop: 26, minHeight: 52 }} />
        </View>
        <Input label="Note pour votre barbier" value={note} onChangeText={setNote} multiline maxLength={500} hint="Facultatif." />
      </Section>
    </Screen>
  );
}

function Line({ label, value, strong, gold }: { label: string; value: string; strong?: boolean; gold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.lg }}>
      <T v={strong ? 'heading' : 'body'} c={gold ? 'gold' : 'white'} style={{ flex: 1 }}>{label}</T><T v={strong ? 'heading' : 'body'} c={gold ? 'gold' : 'white'}>{value}</T>
    </View>
  );
}
const s = StyleSheet.create({
  ticket: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space.xl },
  tear: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: color.goldDeep, marginVertical: space.lg },
});
