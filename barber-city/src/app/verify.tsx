import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AuthFrame } from '@/components/AuthFrame';
import { Button } from '@/components/Button';
import { Input } from '@/components/fields';
import { useToast } from '@/components/feedback';
import { afterAuth } from '@/lib/after-auth';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

const WAIT = 60;

export default function Verify() {
  const { email = '', next } = useLocalSearchParams<{ email: string; next?: string }>();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(WAIT);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (token: string) => {
    setBusy(true);
    setProblem(undefined);
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
    setBusy(false);
    if (error) return setProblem(errorText(error));
    afterAuth(next);
  };
  const resend = async () => {
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) return setProblem(errorText(error));
    setWait(WAIT);
    toast('Nouveau code envoyé.');
  };

  return (
    <AuthFrame title="Consultez vos e-mails" body={`Si ${email} est nouveau chez Barber City, un code à 6 chiffres vient d’être envoyé. Vous avez déjà un compte ? Revenez en arrière et connectez-vous.`}>
      <Input label="Code à 6 chiffres" value={code} error={problem} autoFocus keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6}
        style={{ fontSize: 26, letterSpacing: 10 }}
        onChangeText={(v) => { const digits = v.replace(/\D/g, ''); setCode(digits); if (digits.length === 6 && !busy) void verify(digits); }} />
      <View style={{ gap: space.sm }}>
        <Button title="Confirmer l’e-mail" onPress={() => void verify(code)} busy={busy} disabled={code.length !== 6} />
        <Button title={wait > 0 ? `Envoyer un nouveau code dans ${wait} s` : 'Envoyer un nouveau code'} kind="plain" disabled={wait > 0} onPress={() => void resend()} />
      </View>
    </AuthFrame>
  );
}
