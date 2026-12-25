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
  name: z.string().trim().min(1, 'Saisissez un nom.').max(80, '80 caractères maximum.'),
  description: z.string().trim().max(300, '300 caractères maximum.'),
  category: z.enum(['men', 'children']),
  duration_minutes: z.number(),
  price: z.string().refine((v) => parseMoney(v) !== null, 'Saisissez un prix, par exemple 28 ou 28,50.'),
  active: z.boolean(),
});
const DURATIONS = Array.from({ length: 36 }, (_, i) => (i + 1) * 5);

export default function EditService() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const services = useQuery(servicesQuery);
  if (id === 'new') return <Form service={null} />;
  const found = services.data?.find((v) => v.id === id);
  if (found) return <Form key={found.id} service={found} />;
  return <Screen back><Load query={services}>{() => <Empty title="Cette prestation n’existe plus" />}</Load></Screen>;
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
    onSuccess: () => { toast(service ? 'Prestation enregistrée.' : 'Prestation ajoutée. Choisissez qui la propose dans Équipe.'); goBack('/manage/services'); },
    onError: (e) => toast(errorText(e)),
  }));
  return (
    <Screen back title={service ? 'Modifier la prestation' : 'Nouvelle prestation'} footer={<Button title="Enregistrer la prestation" onPress={() => void submit()} busy={save.isPending} />}>
      <FormInput control={control} name="name" label="Nom" />
      <FormInput control={control} name="description" label="Description" hint="Une ou deux phrases que les clients lisent avant de choisir." multiline />
      <FieldFrame label="Carte">
        <Controller control={control} name="category" render={({ field }) => <Segmented label="Carte" value={field.value} onChange={field.onChange} options={[{ value: 'men', label: 'Hommes' }, { value: 'children', label: 'Enfants' }]} />} />
      </FieldFrame>
      <FormInput control={control} name="price" label={`Prix en ${currency}`} hint="Les rendez-vous déjà pris gardent leur prix." keyboardType="decimal-pad" />
      <Controller control={control} name="duration_minutes" render={({ field }) => (
        <Select label="Durée" value={field.value} onChange={field.onChange} hint="Le temps d’occupation du fauteuil." options={DURATIONS.map((m) => ({ value: m, label: formatDuration(m) }))} />
      )} />
      <Controller control={control} name="active" render={({ field }) => <Toggle label="Proposée aux clients" hint="Désactivez pour la masquer sans perdre son historique" value={field.value} onChange={field.onChange} />} />
    </Screen>
  );
}
