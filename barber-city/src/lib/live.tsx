import { focusManager, useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { useToast } from '@/components/feedback';

import { isShopApp } from './env';
import { registerPush } from './push';
import { useSession } from './session';
import { supabase } from './supabase';

/** Keeps every screen current: realtime events in, stale queries out. Renders nothing. */
export function LiveUpdates() {
  const client = useQueryClient();
  const toast = useToast();
  const { ready, userId, isStaff } = useSession();

  // Coming back to the app counts as focus, so anything missed while away is refetched.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const refresh = (...keys: string[]) => keys.forEach((k) => void client.invalidateQueries({ queryKey: [k] }));
    const channel = supabase.channel(`live-${userId ?? 'guest'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'availability_pings' }, () => refresh('days', 'slots'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shop_pings' }, () =>
        refresh('shop', 'hours', 'closures', 'services', 'barbers', 'promotions', 'time-off', 'days', 'slots'));
    if (userId) {
      channel
        .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () =>
          refresh('appointments', 'dashboard', 'report', 'payments'))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (e) => {
          refresh('notifications');
          // A customer's own booking already has its confirmation screen.
          if (isShopApp || e.new.kind === 'reminder' || e.new.kind === 'offer') toast(`${e.new.title}. ${e.new.body}`);
        });
    }
    let dropped = false;
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED' && dropped) { dropped = false; void client.invalidateQueries(); }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') dropped = true;
    });
    return () => { void supabase.removeChannel(channel); };
  }, [client, toast, userId]);

  // Refresh the push token quietly. Permission is only requested from a button.
  // Pushes go to every phone of an account, so the team gets them in the shop app only.
  useEffect(() => {
    if (ready && userId && isStaff === isShopApp) void registerPush(false);
  }, [ready, userId, isStaff]);

  useEffect(() => {
    if (Platform.OS === 'web' || !userId) return;
    const open = (r: Notifications.NotificationResponse | null) => {
      const id = r?.notification.request.content.data?.appointmentId;
      if (typeof id === 'string') router.push(isShopApp ? `/manage/booking/${id}` : `/booking/${id}`);
    };
    open(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [userId]);

  return null;
}
