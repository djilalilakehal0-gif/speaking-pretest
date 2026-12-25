import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthFrame } from '@/components/AuthFrame';
import { Button } from '@/components/Button';
import { FormInput } from '@/components/fields';
import { useToast } from '@/components/feedback';
import { T } from '@/components/Text';
import { afterAuth } from '@/lib/after-auth';
import { errorText } from '@/lib/errors';
import { email, password } from '@/lib/forms';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

const schema = z.object({ email });
const resetSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Saisissez les 6 chiffres reçus par e-mail.'), password });

export default function Forgot() {
  const toast = useToast();
  const [address, setAddress] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const ask = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  const reset = useForm({ resolver: zodResolver(resetSchema), defaultValues: { code: '', password: '' } });

  const send = ask.handleSubmit(async (v) => {
    setProblem(null);
    const { error } = await supabase.auth.resetPasswordForEmail(v.email);
    if (error) setProblem(errorText(error));
    else setAddress(v.email);
  });
  const save = reset.handleSubmit(async (v) => {
    setProblem(null);
    if (!verified) {
      const { error } = await supabase.auth.verifyOtp({ email: address!, token: v.code, type: 'recovery' });
      if (error) return setProblem(errorText(error));
      setVerified(true); // a code works once; a rejected password must not ask for it again
    }
    const { error } = await supabase.auth.updateUser({ password: v.password });
    if (error) return setProblem(errorText(error));
    toast('Mot de passe modifié. Vous êtes connecté.');
    afterAuth();
  });

  return (
    <AuthFrame title="Mot de passe oublié" body={address ? `Si un compte existe pour ${address}, un code à 6 chiffres vient de lui être envoyé.` : 'Saisissez votre e-mail et nous vous enverrons un code.'}>
      {address ? (
        <>
          {!verified && <FormInput key="code" control={reset.control} name="code" label="Code à 6 chiffres" keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />}
          <FormInput key="password" control={reset.control} name="password" label="Nouveau mot de passe" hint="8 caractères minimum." secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        </>
      ) : (
        <FormInput control={ask.control} name="email" label="E-mail" keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={() => void send()} />
      )}
      {problem && <T c="burgundyText" accessibilityLiveRegion="assertive" style={{ marginBottom: space.lg }}>{problem}</T>}
      {address ? (
        <>
          <Button title="Enregistrer le mot de passe" onPress={() => void save()} busy={reset.formState.isSubmitting} />
          <Button title="Utiliser un autre e-mail" kind="plain" onPress={() => { setAddress(null); setVerified(false); setProblem(null); }} style={{ marginTop: space.sm }} />
        </>
      ) : <Button title="Envoyer le code" onPress={() => void send()} busy={ask.formState.isSubmitting} />}
    </AuthFrame>
  );
}
