import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from './supabase';

const supported = Platform.OS !== 'web' && Device.isDevice;
let current: string | null = null;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }),
  });
}

export type PushState = 'on' | 'ask' | 'blocked' | 'unsupported';

export async function pushState(): Promise<PushState> {
  if (!supported) return 'unsupported';
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  return granted ? 'on' : canAskAgain ? 'ask' : 'blocked';
}

/** Registers this phone for the signed-in user. Only asks for permission when `ask` is set. */
export async function registerPush(ask: boolean): Promise<PushState> {
  if (!supported) return 'unsupported';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('bookings', {
      // eslint-disable-next-line import/namespace -- exported from a platform-specific file the rule can't follow
      name: 'Bookings and reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#D2AE62',
    });
  }
  let state = await pushState();
  if (state === 'ask' && ask) {
    await Notifications.requestPermissionsAsync();
    state = await pushState();
  }
  if (state !== 'on') return state;

  const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return 'unsupported'; // built without EAS_PROJECT_ID: in-app notifications only
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await supabase.rpc('save_push_token', { p_token: data });
    if (error) throw error;
    current = data;
  } catch (e) {
    console.warn('Push registration failed; it is retried on the next launch.', e);
  }
  return state;
}

export async function forgetPushToken(): Promise<void> {
  if (!current) return;
  await supabase.rpc('remove_push_token', { p_token: current });
  current = null;
}
