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
import { email } from '@/lib/forms';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

const schema = z.object({ email, password: z.string().min(1, 'Enter your password.') });

export default function SignIn() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [problem, setProblem] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const submit = handleSubmit(async (values) => {
    setProblem(null);
    const { error } = await supabase.auth.signInWithPassword(values);
    if (!error) return afterAuth(next);
    if (error.message === 'Email not confirmed') {
      await supabase.auth.resend({ type: 'signup', email: values.email });
      return router.push({ pathname: '/verify', params: { email: values.email, next } });
    }
    setProblem(errorText(error));
  });

  return (
    <AuthFrame back={!isShopApp} title={isShopApp ? 'Run the shop' : 'Welcome back'}
      body={isShopApp ? 'Sign in to your calendar, customers and takings.' : 'Sign in to see and change your bookings.'}>
      <FormInput control={control} name="email" label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" />
      <FormInput control={control} name="password" label="Password" secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={() => void submit()} />
      {problem && <T c="burgundyText" accessibilityLiveRegion="assertive" style={{ marginBottom: space.lg }}>{problem}</T>}
      <View style={{ gap: space.sm }}>
        <Button title="Sign in" onPress={() => void submit()} busy={formState.isSubmitting} />
        <Button title="Forgot your password?" kind="plain" onPress={() => router.push('/forgot')} />
        <Button title="Create an account" kind="outline" onPress={() => router.replace({ pathname: '/sign-up', params: { next } })} />
      </View>
    </AuthFrame>
  );
}
