import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/Button';
import { useToast } from '@/components/feedback';
import { FormInput } from '@/components/fields';
import { goBack, Screen } from '@/components/Screen';
import { useSaveProfile } from '@/lib/api';
import { errorText } from '@/lib/errors';
import { fullName, phone } from '@/lib/forms';
import { useSession } from '@/lib/session';

const schema = z.object({ full_name: fullName, phone });

export default function EditProfile() {
  const { profile } = useSession();
  const save = useSaveProfile();
  const toast = useToast();
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), values: { full_name: profile?.full_name ?? '', phone: profile?.phone ?? '' } });
  const submit = handleSubmit((v) => save.mutate(v, {
    onSuccess: () => { toast('Details saved.'); goBack('/profile'); },
    onError: (e) => toast(errorText(e)),
  }));
  return (
    <Screen back title="Your details" footer={<Button title="Save details" onPress={() => void submit()} busy={save.isPending} />}>
      <FormInput control={control} name="full_name" label="Full name" autoComplete="name" autoCapitalize="words" />
      <FormInput control={control} name="phone" label="Phone" keyboardType="phone-pad" autoComplete="tel" />
    </Screen>
  );
}
