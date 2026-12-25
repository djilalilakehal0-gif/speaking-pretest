import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import { Avatar, Empty, Load, Row } from '@/components/bits';
import { Button } from '@/components/Button';
import { useConfirm, useToast } from '@/components/feedback';
import { FormInput, Select } from '@/components/fields';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { useChildren, useDeleteChild, useSaveChild } from '@/lib/api';
import { errorText } from '@/lib/errors';
import type { Child } from '@/lib/types';
import { space } from '@/theme';

const YEAR = new Date().getFullYear();
const schema = z.object({
  name: z.string().trim().min(1, 'Saisissez un nom.').max(60, '60 caractères maximum.'),
  birth_year: z.number('Choisissez une année.'),
  notes: z.string().trim().max(300, '300 caractères maximum.'),
});

export default function Children() {
  const children = useChildren();
  const [editing, setEditing] = useState<Child | 'new' | null>(null);
  return (
    <Screen back title="Vos enfants" footer={children.data?.length ? <Button title="Ajouter un enfant" icon={Plus} onPress={() => setEditing('new')} /> : undefined}>
      <Load query={children}>
        {(list) => list.length === 0 ? (
          <Empty title="Venez avec les petits" body="Ajoutez un enfant et réservez ses coupes depuis votre compte." action="Ajouter un enfant" onAction={() => setEditing('new')} />
        ) : list.map((c) => (
          <Row key={c.id} left={<Avatar name={c.name} size={48} />} title={c.name} sub={[`Année de naissance : ${c.birth_year}`, c.notes].filter(Boolean).join('. ')} onPress={() => setEditing(c)} />
        ))}
      </Load>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Ajouter un enfant' : 'Modifier l’enfant'}>
        {editing && <ChildForm child={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </Screen>
  );
}

function ChildForm({ child, onDone }: { child: Child | null; onDone: () => void }) {
  const save = useSaveChild();
  const remove = useDeleteChild();
  const toast = useToast();
  const confirm = useConfirm();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: child?.name ?? '', birth_year: child?.birth_year as number, notes: child?.notes ?? '' } });
  const year = useWatch({ control: form.control, name: 'birth_year' });
  const submit = form.handleSubmit((v) => save.mutate({ id: child?.id, ...v, notes: v.notes || null }, { onSuccess: onDone, onError: (e) => toast(errorText(e)) }));
  const drop = async () => {
    onDone();
    await new Promise((r) => setTimeout(r, 400)); // iOS can't open a dialog while a sheet is still closing
    if (await confirm({ title: `Retirer ${child!.name} ?`, body: 'Les rendez-vous déjà pris pour lui ne changent pas.', yes: 'Retirer', no: 'Conserver', danger: true }))
      remove.mutate(child!.id, { onError: (e) => toast(errorText(e)) });
  };
  return (
    <View>
      <FormInput control={form.control} name="name" label="Prénom" autoCapitalize="words" />
      <Select label="Année de naissance" value={year} onChange={(v) => form.setValue('birth_year', v, { shouldValidate: true })}
        options={Array.from({ length: 19 }, (_, i) => ({ value: YEAR - i, label: String(YEAR - i) }))} error={form.formState.errors.birth_year?.message} />
      <FormInput control={form.control} name="notes" label="Ce que le barbier doit savoir" hint="Facultatif. Par exemple : sensible au bruit de la tondeuse." multiline />
      <View style={{ gap: space.sm }}>
        <Button title={child ? 'Enregistrer' : 'Ajouter l’enfant'} onPress={() => void submit()} busy={save.isPending} />
        {child && <Button title="Retirer l’enfant" kind="danger" onPress={() => void drop()} />}
      </View>
    </View>
  );
}
