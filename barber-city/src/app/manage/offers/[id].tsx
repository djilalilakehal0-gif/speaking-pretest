import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import { Empty, Load, Segmented, Toggle } from '@/components/bits';
import { Button } from '@/components/Button';
import { useConfirm, useToast } from '@/components/feedback';
import { DateSelect, FieldFrame, FormInput } from '@/components/fields';
import { goBack, Screen } from '@/components/Screen';
import { promotionsQuery, useAnnounce, useDeletePromotion, useSavePromotion, useShop } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { moneyInput, parseMoney } from '@/lib/money';
import { today } from '@/lib/time';
import type { Promotion } from '@/lib/types';
import { space } from '@/theme';

const schema = z.object({
  title: z.string().trim().min(1, 'Saisissez un titre.').max(80, '80 caractères maximum.'),
  description: z.string().trim().max(200, '200 caractères maximum.'),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, 'De 3 à 20 lettres et chiffres, sans espace.'),
  kind: z.enum(['percent', 'fixed']),
  value: z.string(),
  category: z.enum(['all', 'men', 'children']),
  starts_on: z.string(),
  ends_on: z.string().nullable(),
  max_uses: z.string().trim().regex(/^([1-9]\d{0,5})?$/, 'Saisissez un nombre entier ou laissez vide.'),
  once_per_customer: z.boolean(), featured: z.boolean(), active: z.boolean(),
}).superRefine((v, ctx) => {
  const n = v.kind === 'percent' ? (/^\d{1,3}$/.test(v.value.trim()) ? Number(v.value) : 0) : parseMoney(v.value) ?? 0;
  if (n <= 0 || (v.kind === 'percent' && n > 100)) ctx.addIssue({ code: 'custom', path: ['value'], message: v.kind === 'percent' ? 'Saisissez un nombre entier de 1 à 100.' : 'Saisissez un montant, par exemple 5 ou 7,50.' });
  if (v.ends_on && v.ends_on < v.starts_on) ctx.addIssue({ code: 'custom', path: ['ends_on'], message: 'La fin doit être après le début.' });
});

export default function EditOffer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const offers = useQuery(promotionsQuery);
  if (id === 'new') return <Form offer={null} />;
  const found = offers.data?.find((o) => o.id === id);
  if (found) return <Form key={found.id} offer={found} />;
  return <Screen back><Load query={offers}>{() => <Empty title="Cette offre n’existe plus" />}</Load></Screen>;
}

function Form({ offer }: { offer: Promotion | null }) {
  const { tz, currency } = useShop();
  const save = useSavePromotion();
  const remove = useDeletePromotion();
  const announce = useAnnounce();
  const toast = useToast();
  const confirm = useConfirm();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: offer?.title ?? '', description: offer?.description ?? '', code: offer?.code ?? '', kind: offer?.kind ?? 'percent' as const,
      value: offer ? (offer.kind === 'percent' ? String(offer.value) : moneyInput(offer.value)) : '', category: offer?.category ?? 'all' as const,
      starts_on: offer?.starts_on ?? today(tz), ends_on: offer?.ends_on ?? null, max_uses: offer?.max_uses ? String(offer.max_uses) : '',
      once_per_customer: offer?.once_per_customer ?? true, featured: offer?.featured ?? true, active: offer?.active ?? true,
    },
  });
  const kind = useWatch({ control, name: 'kind' });
  const submit = handleSubmit((v) => save.mutate({
    ...v, id: offer?.id, value: v.kind === 'percent' ? Number(v.value) : parseMoney(v.value)!, category: v.category === 'all' ? null : v.category, max_uses: v.max_uses ? Number(v.max_uses) : null,
  }, { onSuccess: () => { toast('Offre enregistrée.'); goBack('/manage/offers'); }, onError: (e) => toast(errorText(e)) }));
  const send = async () => {
    if (await confirm({ title: 'Envoyer cette offre ?', body: 'Elle sera envoyée à tous les clients qui acceptent de recevoir des offres.', yes: 'Envoyer l’offre' }))
      announce.mutate(offer!.id, { onSuccess: (n) => toast(n ? `Envoyée à ${n} client${n > 1 ? 's' : ''}.` : 'Aucun client n’a encore activé les offres.'), onError: (e) => toast(errorText(e)) });
  };
  const drop = async () => {
    if (await confirm({ title: 'Supprimer cette offre ?', body: 'Les rendez-vous qui l’ont utilisée gardent leur réduction.', yes: 'Supprimer l’offre', no: 'Conserver', danger: true }))
      remove.mutate(offer!.id, { onSuccess: () => goBack('/manage/offers'), onError: (e) => toast(errorText(e)) });
  };

  return (
    <Screen back title={offer ? 'Modifier l’offre' : 'Nouvelle offre'} footer={<Button title="Enregistrer l’offre" onPress={() => void submit()} busy={save.isPending} />}>
      <FormInput control={control} name="title" label="Titre" placeholder="10 % sur votre prochain rendez-vous" />
      <FormInput control={control} name="description" label="Description" multiline />
      <FormInput control={control} name="code" label="Code" autoCapitalize="characters" autoCorrect={false} />
      <FieldFrame label="Réduction">
        <Controller control={control} name="kind" render={({ field }) => <Segmented label="Réduction" value={field.value} onChange={field.onChange} options={[{ value: 'percent', label: 'Pourcentage' }, { value: 'fixed', label: 'Montant' }]} />} />
      </FieldFrame>
      <FormInput control={control} name="value" label={kind === 'percent' ? 'Réduction en %' : `Réduction en ${currency}`} keyboardType="decimal-pad" />
      <FieldFrame label="Valable sur">
        <Controller control={control} name="category" render={({ field }) => <Segmented label="Valable sur" value={field.value} onChange={field.onChange} options={[{ value: 'all', label: 'Tout' }, { value: 'men', label: 'Hommes' }, { value: 'children', label: 'Enfants' }]} />} />
      </FieldFrame>
      <Controller control={control} name="starts_on" render={({ field }) => <DateSelect label="Début" value={field.value} onChange={(d) => d && field.onChange(d)} />} />
      <Controller control={control} name="ends_on" render={({ field, fieldState }) => <DateSelect label="Fin" value={field.value} onChange={field.onChange} placeholder="Sans date de fin" clearable="Sans date de fin" error={fieldState.error?.message} />} />
      <FormInput control={control} name="max_uses" label="Nombre d’utilisations" hint="Laissez vide pour ne pas limiter." keyboardType="number-pad" />
      <Controller control={control} name="once_per_customer" render={({ field }) => <Toggle label="Une fois par client" value={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="featured" render={({ field }) => <Toggle label="Afficher sur l’accueil" hint="Sinon, seuls ceux qui ont le code peuvent l’utiliser" value={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="active" render={({ field }) => <Toggle label="Active" value={field.value} onChange={field.onChange} />} />
      {offer && (
        <View style={{ gap: space.sm, marginTop: space.xl }}>
          <Button title="Envoyer aux clients" kind="outline" onPress={() => void send()} busy={announce.isPending} disabled={!offer.active} />
          <Button title="Supprimer l’offre" kind="danger" onPress={() => void drop()} />
        </View>
      )}
    </Screen>
  );
}
