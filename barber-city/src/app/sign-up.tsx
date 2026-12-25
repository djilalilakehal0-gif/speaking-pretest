import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import { AuthFrame } from '@/components/AuthFrame';
import { Button } from '@/components/Button';
import { FormInput } from '@/components/fields';
import { T } from '@/components/Text';
import { afterAuth } from '@/lib/after-auth';
import { isShopApp } from '@/lib/env';
import { errorText } from '@/lib/errors';
import { email, fullName, password, phone } from '@/lib/forms';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

const schema = z.object({ full_name: fullName, phone, email, password });

export default function SignUp() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [problem, setProblem] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema), defaultValues: { full_name: '', phone: '', email: '', password: '' },
  });

  const submit = handleSubmit(async ({ email: address, password: secret, ...data }) => {
    setProblem(null);
    const { data: result, error } = await supabase.auth.signUp({ email: address, password: secret, options: { data } });
    if (error) return setProblem(errorText(error));
    if (result.session) return afterAuth(next); // email confirmation is switched off in Supabase
    // Supabase answers the same way for an address that already exists, on purpose:
    // it keeps strangers from finding out who has an account.
    router.push({ pathname: '/verify', params: { email: address, next } });
  });

  return (
    <AuthFrame title={isShopApp ? 'Join the team' : 'Join Barber City'}
      body={isShopApp ? 'Create your account, then the owner gives you access.' : 'One account for you and your children.'}>
      <FormInput control={control} name="full_name" label="Full name" autoComplete="name" textContentType="name" autoCapitalize="words" />
      <FormInput control={control} name="phone" label="Phone" hint={isShopApp ? undefined : 'So your barber can reach you about a booking.'} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      <FormInput control={control} name="email" label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" />
      <FormInput control={control} name="password" label="Password" hint="At least 8 characters." secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
      {problem && <T c="burgundyText" accessibilityLiveRegion="assertive" style={{ marginBottom: space.lg }}>{problem}</T>}
      <View style={{ gap: space.sm }}>
        <Button title="Create account" onPress={() => void submit()} busy={formState.isSubmitting} />
        <Button title="I already have an account" kind="plain" onPress={() => router.replace({ pathname: '/sign-in', params: { next } })} />
      </View>
    </AuthFrame>
  );
}
