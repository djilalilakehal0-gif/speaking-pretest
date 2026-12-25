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
const resetSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6 digits from the email.'), password });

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
    toast('Password changed. You’re signed in.');
    afterAuth();
  });

  return (
    <AuthFrame title="Reset password" body={address ? `If ${address} has an account, a 6-digit code is on its way.` : 'Enter your email and we’ll send you a code.'}>
      {address ? (
        <>
          {!verified && <FormInput key="code" control={reset.control} name="code" label="6-digit code" keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />}
          <FormInput key="password" control={reset.control} name="password" label="New password" hint="At least 8 characters." secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        </>
      ) : (
        <FormInput control={ask.control} name="email" label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={() => void send()} />
      )}
      {problem && <T c="burgundyText" accessibilityLiveRegion="assertive" style={{ marginBottom: space.lg }}>{problem}</T>}
      {address ? (
        <>
          <Button title="Save new password" onPress={() => void save()} busy={reset.formState.isSubmitting} />
          <Button title="Use another email" kind="plain" onPress={() => { setAddress(null); setVerified(false); setProblem(null); }} style={{ marginTop: space.sm }} />
        </>
      ) : <Button title="Send code" onPress={() => void send()} busy={ask.formState.isSubmitting} />}
    </AuthFrame>
  );
}
