import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Empty, Load, Segmented, Toggle } from '@/components/bits';
import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { FieldFrame, FormInput, Select } from '@/components/fields';
import { goBack, Screen } from '@/components/Screen';
import { servicesQuery, useSaveService, useShop } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { moneyInput, parseMoney } from '@/lib/money';
import { formatDuration } from '@/lib/time';
import type { Service } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(80, 'Use 80 characters or fewer.'),
  description: z.string().trim().max(300, 'Use 300 characters or fewer.'),
  category: z.enum(['men', 'children']),
  duration_minutes: z.number(),
  price: z.string().refine((v) => parseMoney(v) !== null, 'Enter a price, such as 28 or 28.50.'),
  active: z.boolean(),
});
const DURATIONS = Array.from({ length: 36 }, (_, i) => (i + 1) * 5);

export default function EditService() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const services = useQuery(servicesQuery);
  if (id === 'new') return <Form service={null} />;
  const found = services.data?.find((v) => v.id === id);
  if (found) return <Form key={found.id} service={found} />;
  return <Screen back><Load query={services}>{() => <Empty title="This service is gone" />}</Load></Screen>;
}

function Form({ service }: { service: Service | null }) {
  const { currency } = useShop();
  const save = useSaveService();
  const toast = useToast();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: service?.name ?? '', description: service?.description ?? '', category: service?.category ?? 'men' as const,
      duration_minutes: service?.duration_minutes ?? 30, price: service ? moneyInput(service.price_cents) : '', active: service?.active ?? true,
    },
  });
  const submit = handleSubmit(({ price, ...v }) => save.mutate({ id: service?.id, ...v, price_cents: parseMoney(price)! }, {
    onSuccess: () => { toast(service ? 'Service saved.' : 'Service added. Choose who offers it under Team.'); goBack('/manage/services'); },
    onError: (e) => toast(errorText(e)),
  }));
  return (
    <Screen back title={service ? 'Edit service' : 'New service'} footer={<Button title="Save service" onPress={() => void submit()} busy={save.isPending} />}>
      <FormInput control={control} name="name" label="Name" />
      <FormInput control={control} name="description" label="Description" hint="One or two sentences customers read before choosing." multiline />
      <FieldFrame label="Menu">
        <Controller control={control} name="category" render={({ field }) => <Segmented label="Menu" value={field.value} onChange={field.onChange} options={[{ value: 'men', label: 'Men' }, { value: 'children', label: 'Children' }]} />} />
      </FieldFrame>
      <FormInput control={control} name="price" label={`Price in ${currency}`} hint="Bookings already made keep their price." keyboardType="decimal-pad" />
      <Controller control={control} name="duration_minutes" render={({ field }) => (
        <Select label="Duration" value={field.value} onChange={field.onChange} hint="How long the chair is taken." options={DURATIONS.map((m) => ({ value: m, label: formatDuration(m) }))} />
      )} />
      <Controller control={control} name="active" render={({ field }) => <Toggle label="Offered to customers" hint="Turn off to hide it without losing its history" value={field.value} onChange={field.onChange} />} />
    </Screen>
  );
}
