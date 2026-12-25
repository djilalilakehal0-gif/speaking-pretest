// Every read and write the app makes. Screens never touch Supabase directly.
import {
  infiniteQueryOptions, keepPreviousData, QueryClient, queryOptions, useMutation, useQuery, useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import type { Database, TablesInsert, TablesUpdate } from './database.types';
import { isShopApp } from './env';
import { useSession } from './session';
import { supabase } from './supabase';
import { addDays, daysBetween, today, zonedToIso } from './time';
import type { Appointment, Barber, BarberHours, Customer, Dashboard, PaymentMethod, Report, Role, Service, Shop, Slot, Status } from './types';

type Functions = Database['public']['Functions'];

async function unwrap<T>(request: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await request;
  if (error) throw error;
  return data as NonNullable<T>;
}
async function done(request: PromiseLike<{ error: { message: string } | null }>): Promise<void> {
  const { error } = await request;
  if (error) throw error;
}

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, gcTime: 30 * 60_000, retry: 2 } },
});

// ------------------------------------------------------------------ shop and catalogue

export const shopQuery = queryOptions({
  queryKey: ['shop'], staleTime: 5 * 60_000,
  queryFn: () => unwrap(supabase.from('shop_settings').select().single()),
});
export const hoursQuery = queryOptions({
  queryKey: ['hours'], staleTime: 5 * 60_000,
  queryFn: () => unwrap(supabase.from('business_hours').select().order('weekday')),
});
export const closuresQuery = queryOptions({
  queryKey: ['closures'],
  queryFn: () => unwrap(supabase.from('closures').select().order('starts_on')),
});
export const servicesQuery = queryOptions({
  queryKey: ['services'], staleTime: 5 * 60_000,
  queryFn: () => unwrap(supabase.from('services').select().order('category').order('sort_order').order('name')),
});
export const barbersQuery = queryOptions({
  queryKey: ['barbers'], staleTime: 5 * 60_000,
  queryFn: async () => {
    const rows = await unwrap(
      supabase.from('barbers').select('*, barber_services(service_id), barber_hours(id, weekday, starts, ends)').order('sort_order').order('name'),
    );
    return rows.map(({ barber_services, barber_hours, ...b }) => ({
      ...b, serviceIds: barber_services.map((s) => s.service_id), hours: barber_hours,
    }));
  },
});
export type BarberFull = Barber & { serviceIds: string[]; hours: Pick<BarberHours, 'id' | 'weekday' | 'starts' | 'ends'>[] };

export const promotionsQuery = queryOptions({
  queryKey: ['promotions'],
  queryFn: () => unwrap(supabase.from('promotions').select().order('created_at', { ascending: false })),
});

const FALLBACK: Pick<Shop, 'timezone' | 'currency'> = { timezone: 'Europe/Madrid', currency: 'EUR' };
/** Time zone and currency, needed by almost every screen. The root layout loads them first. */
export function useShop() {
  const { data } = useQuery(shopQuery);
  return { shop: data, tz: data?.timezone ?? FALLBACK.timezone, currency: data?.currency ?? FALLBACK.currency };
}

// ------------------------------------------------------------------ availability

const PAGE = 31;
type SlotArgs = { service?: string; barber?: string; appointment?: string; staff?: boolean };
const slotArgs = (a: SlotArgs) => ({
  p_service: a.service!, p_barber: a.barber, p_appointment: a.appointment, p_staff: a.staff ?? false,
});

export const daysQuery = (a: SlotArgs, tz: string, maxAdvance: number) =>
  infiniteQueryOptions({
    queryKey: ['days', a, tz, maxAdvance], enabled: !!a.service, staleTime: 15_000,
    initialPageParam: today(tz),
    queryFn: ({ pageParam }) => unwrap(supabase.rpc('available_days', {
      ...slotArgs(a), p_from: pageParam,
      p_days: Math.min(PAGE, daysBetween(pageParam, addDays(today(tz), maxAdvance)) + 1),
    })),
    getNextPageParam: (last) => {
      const next = addDays(last[last.length - 1].day, 1);
      return next <= addDays(today(tz), maxAdvance) ? next : undefined;
    },
    select: (d) => d.pages.flat(),
  });

// Times travel in URLs. Postgres writes UTC as +00:00, and a + in a URL turns into a space.
const slot = (s: Slot): Slot => ({ ...s, starts_at: new Date(s.starts_at).toISOString() });

export const slotsQuery = (a: SlotArgs & { day?: string }) =>
  queryOptions({
    queryKey: ['slots', a], enabled: !!a.service && !!a.day, staleTime: 10_000,
    queryFn: async () => (await unwrap(supabase.rpc('available_slots', { ...slotArgs(a), p_day: a.day! }))).map(slot),
  });

/** The first free time for a service within two weeks, for the home screen. */
export const nextSlotQuery = (service: string | undefined, tz: string) =>
  queryOptions({
    queryKey: ['slots', 'next', service, tz], enabled: !!service, staleTime: 30_000,
    queryFn: async (): Promise<Slot | null> => {
      const days = await unwrap(supabase.rpc('available_days', { p_service: service!, p_from: today(tz), p_days: 14 }));
      const first = days.find((d) => d.open_slots > 0);
      if (!first) return null;
      const slots = await unwrap(supabase.rpc('available_slots', { p_service: service!, p_day: first.day }));
      return slots[0] ? slot(slots[0]) : null;
    },
  });

// ------------------------------------------------------------------ a customer's own things

export function useMyAppointments() {
  const { userId } = useSession();
  return useQuery({
    queryKey: ['appointments', 'mine', userId], enabled: !!userId,
    queryFn: () => unwrap(supabase.from('appointments').select().eq('customer_id', userId!).order('starts_at', { ascending: false }).limit(200)),
  });
}
export const appointmentQuery = (id: string) =>
  queryOptions({
    queryKey: ['appointments', 'one', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('appointments')
        .select('*, customer:profiles(id, full_name, phone), payments(*), child:children(birth_year, notes)').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
export function useChildren() {
  const { userId } = useSession();
  return useQuery({
    queryKey: ['children', userId], enabled: !!userId,
    queryFn: () => unwrap(supabase.from('children').select().eq('parent_id', userId!).order('created_at')),
  });
}
export function useNotifications() {
  const { userId } = useSession();
  return useQuery({
    queryKey: ['notifications', userId], enabled: !!userId,
    queryFn: async () => {
      const rows = await unwrap(supabase.from('notifications').select('*, appointment:appointments(customer_id)').order('created_at', { ascending: false }).limit(100));
      // The team books haircuts too: in the customer app they see only what is about their own visits.
      return isShopApp ? rows : rows.filter((n) => !n.appointment || n.appointment.customer_id === userId);
    },
  });
}

// ------------------------------------------------------------------ staff

export type AgendaItem = Appointment & { customer: { full_name: string; phone: string | null } | null };
export const whoIs = (a: Pick<AgendaItem, 'guest_name' | 'child_name' | 'customer'>) => {
  const adult = a.customer?.full_name || a.guest_name || 'Customer';
  return a.child_name ? `${a.child_name} (${adult})` : adult;
};

export const agendaQuery = (from: string, to: string, tz: string) =>
  queryOptions({
    queryKey: ['appointments', 'agenda', from, to, tz], placeholderData: keepPreviousData,
    queryFn: (): Promise<AgendaItem[]> => unwrap(
      supabase.from('appointments').select('*, customer:profiles(full_name, phone)')
        .gte('starts_at', zonedToIso(from, '00:00', tz)).lt('starts_at', zonedToIso(addDays(to, 1), '00:00', tz))
        .neq('status', 'cancelled').order('starts_at').limit(1000),
    ),
  });
export const timeOffQuery = (barber?: string) =>
  queryOptions({
    queryKey: ['time-off', barber ?? 'all'],
    queryFn: () => {
      const q = supabase.from('barber_time_off').select().gte('ends_at', new Date(Date.now() - 40 * 864e5).toISOString()).order('starts_at');
      return unwrap(barber ? q.eq('barber_id', barber) : q);
    },
  });
export const dashboardQuery = queryOptions({
  queryKey: ['dashboard'],
  queryFn: async () => (await unwrap(supabase.rpc('admin_dashboard'))) as unknown as Dashboard,
});
export const reportQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ['report', from, to], placeholderData: keepPreviousData,
    queryFn: async () => (await unwrap(supabase.rpc('admin_report', { p_from: from, p_to: to }))) as unknown as Report,
  });

const CUSTOMER_PAGE = 50;
export const customersQuery = (search: string) =>
  infiniteQueryOptions({
    queryKey: ['customers', search], initialPageParam: 0, placeholderData: keepPreviousData,
    queryFn: ({ pageParam }): Promise<Customer[]> =>
      unwrap(supabase.rpc('admin_customers', { p_search: search, p_limit: CUSTOMER_PAGE, p_offset: pageParam })),
    getNextPageParam: (last, pages) => (last.length === CUSTOMER_PAGE ? pages.length * CUSTOMER_PAGE : undefined),
    select: (d) => d.pages.flat(),
  });
export const customerQuery = (id: string) =>
  queryOptions({
    queryKey: ['customers', 'one', id],
    queryFn: async () => {
      const [rows, visits] = await Promise.all([
        unwrap(supabase.rpc('admin_customers', { p_id: id })),
        unwrap(supabase.from('appointments').select().eq('customer_id', id).order('starts_at', { ascending: false }).limit(100)),
      ]);
      return rows[0] ? { customer: rows[0] as Customer, visits } : null;
    },
  });

export const ledgerQuery = (from: string, to: string, tz: string) =>
  queryOptions({
    queryKey: ['payments', from, to, tz], placeholderData: keepPreviousData,
    queryFn: () => unwrap(
      supabase.from('payments')
        .select('*, appointment:appointments(id, reference, service_name, barber_name, guest_name, child_name, customer:profiles(full_name, phone))')
        .gte('paid_at', zonedToIso(from, '00:00', tz)).lt('paid_at', zonedToIso(addDays(to, 1), '00:00', tz))
        .order('paid_at', { ascending: false }).limit(1000),
    ),
  });
export const unpaidQuery = queryOptions({
  queryKey: ['appointments', 'unpaid'],
  queryFn: async (): Promise<AgendaItem[]> => {
    const rows = await unwrap(supabase.from('appointments').select('*, customer:profiles(full_name, phone)')
      .eq('status', 'completed').order('starts_at', { ascending: false }).limit(1000));
    return rows.filter((a) => a.paid_cents < a.total_cents);
  },
});

// ------------------------------------------------------------------ writes

const BOOKINGS: QueryKey[] = [['appointments'], ['days'], ['slots'], ['dashboard'], ['report'], ['notifications'], ['payments'], ['customers']];

/** Runs a write, then refreshes everything it could have changed. */
function useWrite<A, R>(run: (args: A) => Promise<R>, refresh: QueryKey[]) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () => { for (const queryKey of refresh) void client.invalidateQueries({ queryKey }); },
  });
}

export const useBook = () => useWrite((a: Functions['book_appointment']['Args']) => unwrap(supabase.rpc('book_appointment', a)), BOOKINGS);
export const useStaffBook = () => useWrite((a: Functions['staff_book']['Args']) => unwrap(supabase.rpc('staff_book', a)), BOOKINGS);
export const useReschedule = () =>
  useWrite((a: Functions['reschedule_appointment']['Args']) => unwrap(supabase.rpc('reschedule_appointment', a)), BOOKINGS);
export const useCancel = () =>
  useWrite((a: { id: string; reason?: string }) => unwrap(supabase.rpc('cancel_appointment', { p_appointment: a.id, p_reason: a.reason })), BOOKINGS);
export const useSetStatus = () =>
  useWrite((a: { id: string; status: Status }) => unwrap(supabase.rpc('set_appointment_status', { p_appointment: a.id, p_status: a.status })), BOOKINGS);
export const useRecordPayment = () =>
  useWrite((a: { id: string; cents: number; method: PaymentMethod }) =>
    unwrap(supabase.rpc('record_payment', { p_appointment: a.id, p_amount_cents: a.cents, p_method: a.method })), BOOKINGS);
export const useQuotePromotion = () =>
  useMutation({
    mutationFn: async (a: { code: string; service: string }) =>
      ({ code: a.code.trim().toUpperCase(), ...(await unwrap(supabase.rpc('quote_promotion', { p_code: a.code, p_service: a.service })))[0] }),
  });

export function useSaveProfile() {
  const { userId } = useSession();
  return useWrite((a: Pick<TablesUpdate<'profiles'>, 'full_name' | 'phone' | 'reminders_enabled' | 'offers_enabled'>) =>
    done(supabase.from('profiles').update(a).eq('id', userId!)), [['profile'], ['customers']]);
}
export const useSaveChild = () =>
  useWrite(({ id, ...a }: { id?: string; name: string; birth_year: number; notes: string | null }) =>
    done(id ? supabase.from('children').update(a).eq('id', id) : supabase.from('children').insert(a)), [['children']]);
export const useDeleteChild = () => useWrite((id: string) => done(supabase.from('children').delete().eq('id', id)), [['children']]);
export const useMarkRead = () =>
  useWrite((ids: string[]) => done(supabase.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids)), [['notifications']]);
export const deleteAccount = () => done(supabase.rpc('delete_my_account'));

export const useSaveService = () =>
  useWrite(({ id, ...a }: Pick<Service, 'name' | 'description' | 'category' | 'duration_minutes' | 'price_cents' | 'active'> & { id?: string }) =>
    done(id ? supabase.from('services').update(a).eq('id', id) : supabase.from('services').insert({ ...a, sort_order: 100 })),
  [['services'], ['days'], ['slots']]);

export const useSaveBarber = () =>
  useWrite((a: {
    id: string | null; name: string; title: string; bio: string; photo_url: string | null; active: boolean;
    serviceIds: string[]; hours: { weekday: number; starts: string; ends: string }[];
  }) => unwrap(supabase.rpc('save_barber', {
    p_id: a.id as string, p_name: a.name, p_title: a.title, p_bio: a.bio, p_photo_url: a.photo_url as string,
    p_active: a.active, p_service_ids: a.serviceIds, p_hours: a.hours,
  })), [['barbers'], ['days'], ['slots']]);

export async function uploadBarberPhoto(uri: string, mime = 'image/jpeg'): Promise<string> {
  const body = await (await fetch(uri)).arrayBuffer();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${mime.split('/')[1]}`;
  const bucket = supabase.storage.from('barbers');
  const { error } = await bucket.upload(path, body, { contentType: mime, cacheControl: '31536000' });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** Adds time off and returns how many confirmed bookings now fall inside it. */
export const useAddTimeOff = () =>
  useWrite(async (a: { barber_id: string; starts_at: string; ends_at: string; reason: string | null }) => {
    await done(supabase.from('barber_time_off').insert(a));
    const { count, error } = await supabase.from('appointments').select('id', { count: 'exact', head: true })
      .eq('barber_id', a.barber_id).eq('status', 'confirmed').lt('starts_at', a.ends_at).gt('ends_at', a.starts_at);
    if (error) throw error;
    return count ?? 0;
  }, [['time-off'], ['days'], ['slots']]);
export const useDeleteTimeOff = () =>
  useWrite((id: string) => done(supabase.from('barber_time_off').delete().eq('id', id)), [['time-off'], ['days'], ['slots']]);

export const useSavePromotion = () =>
  useWrite(({ id, ...a }: TablesInsert<'promotions'>) =>
    done(id ? supabase.from('promotions').update(a).eq('id', id) : supabase.from('promotions').insert(a)), [['promotions']]);
export const useDeletePromotion = () => useWrite((id: string) => done(supabase.from('promotions').delete().eq('id', id)), [['promotions']]);
export const useAnnounce = () => useWrite(async (id: string) => {
  const { data, error } = await supabase.rpc('announce_promotion', { p_promotion: id });
  if (error) throw error;
  return data;
}, []);

export const useSaveShop = () =>
  useWrite((a: TablesUpdate<'shop_settings'>) => done(supabase.from('shop_settings').update(a).eq('id', 1)), [['shop'], ['days'], ['slots']]);
export const useSaveHours = () =>
  useWrite(async (rows: { weekday: number; opens: string; closes: string; closed: boolean }[]) => {
    await Promise.all(rows.map(({ weekday, ...r }) => done(supabase.from('business_hours').update(r).eq('weekday', weekday))));
  }, [['hours'], ['days'], ['slots']]);
/** Adds a closure and returns how many confirmed bookings now fall inside it. */
export const useAddClosure = (tz: string) =>
  useWrite(async (a: { starts_on: string; ends_on: string; reason: string | null }) => {
    await done(supabase.from('closures').insert(a));
    const { count, error } = await supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('status', 'confirmed')
      .gte('starts_at', zonedToIso(a.starts_on, '00:00', tz)).lt('starts_at', zonedToIso(addDays(a.ends_on, 1), '00:00', tz));
    if (error) throw error;
    return count ?? 0;
  }, [['closures'], ['days'], ['slots']]);
export const useDeleteClosure = () =>
  useWrite((id: string) => done(supabase.from('closures').delete().eq('id', id)), [['closures'], ['days'], ['slots']]);

export const useSetRole = () =>
  useWrite((a: { user: string; role: Role; barber?: string }) =>
    done(supabase.rpc('set_user_role', { p_user: a.user, p_role: a.role, p_barber: a.barber })), [['customers'], ['profile']]);
