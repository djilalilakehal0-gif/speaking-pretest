import { BodoniModa_500Medium } from '@expo-google-fonts/bodoni-moda/500Medium';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Empty } from '@/components/bits';
import { FeedbackProvider } from '@/components/feedback';
import { InstallHint } from '@/components/InstallHint';
import { queryClient } from '@/lib/api';
import { isConfigured, isShopApp } from '@/lib/env';
import { LiveUpdates } from '@/lib/live';
import { SessionProvider } from '@/lib/session';
import { color } from '@/theme';

export { ErrorBoundary } from '@/components/Crash';

void SplashScreen.preventAutoHideAsync();

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.ink, card: color.ink, primary: color.gold, text: color.white, border: color.line } };

export default function RootLayout() {
  const [loaded, failed] = useFonts({ BodoniModa_500Medium, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold });
  const ready = loaded || !!failed; // system fonts are better than no app
  useEffect(() => { if (ready) SplashScreen.hide(); }, [ready]);
  useEffect(() => { if (Platform.OS === 'web') document.documentElement.lang = 'fr'; }, []);
  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!isConfigured ? (
        <View style={{ flex: 1, backgroundColor: color.ink, justifyContent: 'center', padding: 24 }}>
          <Empty title="Connectez votre base de données" body="Renseignez EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY, puis relancez l’application. Les étapes sont dans le README." />
        </View>
      ) : (
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <ThemeProvider value={theme}>
              <FeedbackProvider>
                <LiveUpdates />
                <InstallHint />
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.ink } }}>
                  <Stack.Screen name="index" options={{ animation: 'none' }} />
                  <Stack.Screen name="sign-in" options={{ animation: isShopApp ? 'fade' : 'default' }} />
                  {/* Screens not named here (account, notifications, book/time) belong to both apps. */}
                  <Stack.Protected guard={!isShopApp} redirectTo="/">
                    <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
                    <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                    <Stack.Screen name="barber/[id]" />
                    <Stack.Screen name="book/barber" />
                    <Stack.Screen name="book/review" />
                    <Stack.Screen name="book/done" options={{ animation: 'fade', gestureEnabled: false }} />
                    <Stack.Screen name="booking/[id]" />
                    <Stack.Screen name="children" />
                    <Stack.Screen name="hours" />
                  </Stack.Protected>
                  <Stack.Protected guard={isShopApp} redirectTo="/">
                    <Stack.Screen name="manage" options={{ animation: 'fade' }} />
                    <Stack.Screen name="no-access" options={{ animation: 'fade' }} />
                  </Stack.Protected>
                </Stack>
              </FeedbackProvider>
            </ThemeProvider>
          </SessionProvider>
        </QueryClientProvider>
      )}
    </SafeAreaProvider>
  );
}
