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
  title: z.string().trim().min(1, 'Enter a title.').max(80, 'Use 80 characters or fewer.'),
  description: z.string().trim().max(200, 'Use 200 characters or fewer.'),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, 'Use 3 to 20 letters and numbers, without spaces.'),
  kind: z.enum(['percent', 'fixed']),
  value: z.string(),
  category: z.enum(['all', 'men', 'children']),
  starts_on: z.string(),
  ends_on: z.string().nullable(),
  max_uses: z.string().trim().regex(/^([1-9]\d{0,5})?$/, 'Enter a whole number, or leave this empty.'),
  once_per_customer: z.boolean(), featured: z.boolean(), active: z.boolean(),
}).superRefine((v, ctx) => {
  const n = v.kind === 'percent' ? (/^\d{1,3}$/.test(v.value.trim()) ? Number(v.value) : 0) : parseMoney(v.value) ?? 0;
  if (n <= 0 || (v.kind === 'percent' && n > 100)) ctx.addIssue({ code: 'custom', path: ['value'], message: v.kind === 'percent' ? 'Enter a whole number from 1 to 100.' : 'Enter an amount, such as 5 or 7.50.' });
  if (v.ends_on && v.ends_on < v.starts_on) ctx.addIssue({ code: 'custom', path: ['ends_on'], message: 'The end must come after the start.' });
});

export default function EditOffer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const offers = useQuery(promotionsQuery);
  if (id === 'new') return <Form offer={null} />;
  const found = offers.data?.find((o) => o.id === id);
  if (found) return <Form key={found.id} offer={found} />;
  return <Screen back><Load query={offers}>{() => <Empty title="This offer is gone" />}</Load></Screen>;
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
  }, { onSuccess: () => { toast('Offer saved.'); goBack('/manage/offers'); }, onError: (e) => toast(errorText(e)) }));
  const send = async () => {
    if (await confirm({ title: 'Send this offer?', body: 'It goes to every customer who chose to receive offers.', yes: 'Send offer' }))
      announce.mutate(offer!.id, { onSuccess: (n) => toast(n ? `Sent to ${n} ${n === 1 ? 'customer' : 'customers'}.` : 'No one has turned on offers yet.'), onError: (e) => toast(errorText(e)) });
  };
  const drop = async () => {
    if (await confirm({ title: 'Delete this offer?', body: 'Bookings that used it keep their discount.', yes: 'Delete offer', no: 'Keep it', danger: true }))
      remove.mutate(offer!.id, { onSuccess: () => goBack('/manage/offers'), onError: (e) => toast(errorText(e)) });
  };

  return (
    <Screen back title={offer ? 'Edit offer' : 'New offer'} footer={<Button title="Save offer" onPress={() => void submit()} busy={save.isPending} />}>
      <FormInput control={control} name="title" label="Title" placeholder="10% off your next booking" />
      <FormInput control={control} name="description" label="Description" multiline />
      <FormInput control={control} name="code" label="Code" autoCapitalize="characters" autoCorrect={false} />
      <FieldFrame label="Discount">
        <Controller control={control} name="kind" render={({ field }) => <Segmented label="Discount" value={field.value} onChange={field.onChange} options={[{ value: 'percent', label: 'Percent' }, { value: 'fixed', label: 'Amount' }]} />} />
      </FieldFrame>
      <FormInput control={control} name="value" label={kind === 'percent' ? 'Percent off' : `Amount off in ${currency}`} keyboardType="decimal-pad" />
      <FieldFrame label="Works on">
        <Controller control={control} name="category" render={({ field }) => <Segmented label="Works on" value={field.value} onChange={field.onChange} options={[{ value: 'all', label: 'Everything' }, { value: 'men', label: 'Men' }, { value: 'children', label: 'Children' }]} />} />
      </FieldFrame>
      <Controller control={control} name="starts_on" render={({ field }) => <DateSelect label="Starts" value={field.value} onChange={(d) => d && field.onChange(d)} />} />
      <Controller control={control} name="ends_on" render={({ field, fieldState }) => <DateSelect label="Ends" value={field.value} onChange={field.onChange} placeholder="No end date" clearable="No end date" error={fieldState.error?.message} />} />
      <FormInput control={control} name="max_uses" label="Total uses" hint="Leave empty for no limit." keyboardType="number-pad" />
      <Controller control={control} name="once_per_customer" render={({ field }) => <Toggle label="Once per customer" value={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="featured" render={({ field }) => <Toggle label="Show on the home screen" hint="Off means only people with the code can use it" value={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="active" render={({ field }) => <Toggle label="Running" value={field.value} onChange={field.onChange} />} />
      {offer && (
        <View style={{ gap: space.sm, marginTop: space.xl }}>
          <Button title="Send to customers" kind="outline" onPress={() => void send()} busy={announce.isPending} disabled={!offer.active} />
          <Button title="Delete offer" kind="danger" onPress={() => void drop()} />
        </View>
      )}
    </Screen>
  );
}
