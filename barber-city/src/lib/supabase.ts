import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';

import { chunked } from './chunks';
import type { Database } from './database.types';
import { isConfigured, isShopApp, SUPABASE_ANON_KEY, SUPABASE_URL } from './env';

// Sessions live in the Keychain / Keystore on phones, in localStorage on the web.
const storage =
  Platform.OS === 'web'
    ? AsyncStorage
    : chunked({
        get: (k) => SecureStore.getItemAsync(k),
        set: (k, v) => SecureStore.setItemAsync(k, v, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }),
        remove: (k) => SecureStore.deleteItemAsync(k),
      });

// On the web both apps share one address, so each needs its own session.
const storageKey = Platform.OS === 'web' && isShopApp ? 'barber-city-manager-session' : 'barber-city-session';

export const supabase = createClient<Database>(
  isConfigured ? SUPABASE_URL : 'http://localhost',
  isConfigured ? SUPABASE_ANON_KEY : 'missing',
  { auth: { storage, storageKey, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } },
);

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
