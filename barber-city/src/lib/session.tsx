import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { forgetPushToken } from './push';
import { supabase } from './supabase';
import type { Profile } from './types';

type Value = {
  session: Session | null;
  userId: string | undefined;
  profile: Profile | null | undefined;
  /** False until the stored session, and the profile behind it, are known. */
  ready: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  signOut: () => Promise<void>;
};
const Context = createContext<Value | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      // One person's bookings must never flash up for the next one on the same phone.
      if (event === 'SIGNED_OUT') client.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  const userId = session?.user.id;
  const profile = useQuery({
    queryKey: ['profile', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select().eq('id', userId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // The account behind a stored session can be gone (deleted on another phone).
  const orphaned = !!userId && profile.data === null;
  useEffect(() => {
    if (orphaned) void supabase.auth.signOut({ scope: 'local' });
  }, [orphaned]);

  const value = useMemo<Value>(() => {
    const role = userId ? profile.data?.role : undefined;
    return {
      session: session ?? null,
      userId,
      profile: userId ? profile.data : null,
      ready: session !== undefined && (!userId || !profile.isPending),
      isAdmin: role === 'admin',
      isStaff: role === 'admin' || role === 'barber',
      signOut: async () => {
        await forgetPushToken();
        await supabase.auth.signOut({ scope: 'local' });
      },
    };
  }, [session, userId, profile.data, profile.isPending]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSession(): Value {
  const value = useContext(Context);
  if (!value) throw new Error('useSession needs a SessionProvider');
  return value;
}
