import { beforeAll, describe, expect, it } from 'vitest';

import { code, env, guest, ok, service, sql, user } from './helpers';

type User = Awaited<ReturnType<typeof user>>;
let anna: User, ben: User, admin: User, marcoUser: User;
let cut: any, kidsCut: any, fade: any, marco: any, adam: any, sofia: any;

/** The nth working day (Mon-Sat) at least two days ahead, as YYYY-MM-DD. */
function day(nth: number): string {
  const d = new Date(Date.now() + 2 * 864e5);
  for (let i = 0; ; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() !== 0 && i++ === nth) return d.toISOString().slice(0, 10);
}
const slots = (db: any, s: string, d: string, b: string | null = null, extra = {}) =>
  ok<any[]>(db.rpc('available_slots', { p_service: s, p_day: d, p_barber: b, ...extra }));
const book = (db: any, s: string, at: string, more = {}) => db.rpc('book_appointment', { p_service: s, p_starts_at: at, ...more });

beforeAll(async () => {
  sql('truncate public.payments, public.appointments, public.notifications, public.barber_time_off, public.closures, public.push_tokens cascade; delete from auth.users;');
  sql(`update public.shop_settings set timezone='Europe/Madrid', cancel_window_hours=4, max_active_bookings=5, min_notice_minutes=60;`);
  [anna, ben, admin, marcoUser] = await Promise.all([user('Anna'), user('Ben'), user('Boss'), user('Marco')]);
  const services = await ok<any[]>(guest().from('services').select());
  const barbers = await ok<any[]>(guest().from('barbers').select());
  cut = services.find((s) => s.name === 'Coupe Signature');
  fade = services.find((s) => s.name === 'Dégradé junior');
  kidsCut = services.find((s) => s.name === 'Coupe Petit Gentleman');
  [marco, adam, sofia] = ['Marco', 'Adam', 'Sofia'].map((n) => barbers.find((b) => b.name.startsWith(n)));
  sql(`update public.profiles set role='admin' where id='${admin.id}'`);
  await ok(admin.db.rpc('set_user_role', { p_user: marcoUser.id, p_role: 'barber', p_barber: marco.id }));
});

describe('availability', () => {
  it('offers only times inside both shifts, with room for the whole service', async () => {
    const list = await slots(guest(), cut.id, day(0), marco.id);
    const times = list.map((s) => new Date(s.starts_at).toLocaleTimeString('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' }));
    expect(times[0]).toBe('09:00');
    expect(times).toContain('12:15');
    expect(times).not.toContain('12:30'); // would run into lunch
    expect(times.at(-1)).toBe('19:15');
  });

  it('has nothing on closed days, closures, time off or beyond the booking horizon', async () => {
    const sunday = new Date(`${day(0)}T12:00Z`);
    while (sunday.getUTCDay() !== 0) sunday.setUTCDate(sunday.getUTCDate() + 1);
    expect(await slots(guest(), cut.id, sunday.toISOString().slice(0, 10))).toEqual([]);
    expect(await slots(guest(), cut.id, new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10))).toEqual([]);

    const d = day(9);
    const off = await ok<any>(admin.db.from('barber_time_off').insert({ barber_id: marco.id, starts_at: `${d}T00:00Z`, ends_at: `${d}T23:59Z` }).select().single());
    expect(await slots(guest(), cut.id, d, marco.id)).toEqual([]);
    expect((await slots(guest(), cut.id, d)).length).toBeGreaterThan(0);
    await ok(admin.db.from('barber_time_off').delete().eq('id', off.id));

    const c = await ok<any>(admin.db.from('closures').insert({ starts_on: d, ends_on: d }).select().single());
    expect(await slots(guest(), cut.id, d)).toEqual([]);
    const days = await ok<any[]>(guest().rpc('available_days', { p_service: cut.id, p_from: d, p_days: 1 }));
    expect(days).toEqual([{ day: d, open_slots: 0 }]);
    await ok(admin.db.from('closures').delete().eq('id', c.id));
  });

  it('keeps 09:00 at 09:00 across a clock change', () => {
    const at = (d: string) => sql(`select ('${d}'::date + '09:00'::time) at time zone 'Europe/Madrid' at time zone 'UTC'`).slice(11, 16);
    expect([at('2027-03-27'), at('2027-03-29')]).toEqual(['08:00', '07:00']);
  });

  it('applies minimum notice to customers but not to staff', async () => {
    const d = day(0);
    sql('update public.shop_settings set min_notice_minutes = 10080');
    expect(await slots(anna.db, cut.id, d)).toEqual([]);
    expect(await slots(anna.db, cut.id, d, null, { p_staff: true })).toEqual([]);
    expect((await slots(admin.db, cut.id, d, null, { p_staff: true })).length).toBeGreaterThan(0);
    sql('update public.shop_settings set min_notice_minutes = 60');
  });
});

describe('double bookings', () => {
  it('lets exactly one of ten simultaneous requests win', async () => {
    const people = await Promise.all(Array.from({ length: 10 }, (_, i) => user(`Racer ${i}`)));
    const [slot] = await slots(guest(), cut.id, day(1), marco.id);
    const results = await Promise.all(people.map((p) => book(p.db, cut.id, slot.starts_at, { p_barber: marco.id })));
    expect(results.filter((r) => !r.error)).toHaveLength(1);
    expect(results.filter((r) => r.error?.message === 'slot_taken')).toHaveLength(9);
  });

  it('hides overlapping times, and refuses them even when asked directly', async () => {
    const d = day(2);
    const all = await slots(guest(), cut.id, d, marco.id);
    await ok(book(anna.db, cut.id, all[4].starts_at, { p_barber: marco.id })); // 10:00-10:45
    const left = (await slots(guest(), cut.id, d, marco.id)).map((s) => s.starts_at);
    for (const i of [2, 3, 4, 5, 6]) expect(left).not.toContain(all[i].starts_at);
    expect(left).toContain(all[1].starts_at);
    expect(left).toContain(all[7].starts_at);
    expect(await code(book(ben.db, cut.id, all[5].starts_at, { p_barber: marco.id }))).toBe('slot_taken');
    // the constraint holds even for someone with full database access
    expect(() => sql(`insert into public.appointments (barber_id, service_id, service_name, barber_name, category, starts_at, ends_at, price_cents)
      values ('${marco.id}', '${cut.id}', 'x', 'x', 'men', '${all[5].starts_at}', '${all[8].starts_at}', 1)`)).toThrow(/appointments_no_overlap/);
  });

  it('gives "any barber" to a barber who is free', async () => {
    const [slot] = await slots(guest(), cut.id, day(3), marco.id);
    const got = [];
    for (let i = 0; i < 3; i++) got.push((await ok<any>(book(ben.db, cut.id, slot.starts_at))).barber_id);
    expect(new Set(got)).toEqual(new Set([marco.id, adam.id, sofia.id]));
    expect(await code(book(ben.db, cut.id, slot.starts_at))).toBe('slot_taken');
  });

  it('refuses times off the grid, in the past, or outside hours', async () => {
    for (const at of [`${day(1)}T10:07:00Z`, '2020-01-06T10:00:00Z', `${day(1)}T02:00:00Z`])
      expect(await code(book(anna.db, cut.id, at))).toBe('slot_taken');
  });
});

describe('changing a booking', () => {
  it('moves it, frees the old time, and may overlap its own old time', async () => {
    const d = day(4);
    const all = await slots(guest(), cut.id, d, adam.id);
    const a = await ok<any>(book(anna.db, cut.id, all[0].starts_at, { p_barber: adam.id }));
    const free = await slots(anna.db, cut.id, d, adam.id, { p_appointment: a.id });
    expect(free.map((s) => s.starts_at)).toContain(all[1].starts_at);
    // someone else cannot use that option to peek
    expect((await slots(ben.db, cut.id, d, adam.id, { p_appointment: a.id })).map((s) => s.starts_at)).not.toContain(all[0].starts_at);
    const moved = await ok<any>(anna.db.rpc('reschedule_appointment', { p_appointment: a.id, p_starts_at: all[1].starts_at, p_barber: adam.id }));
    expect(moved.starts_at).toBe(all[1].starts_at);
    expect(await code(ben.db.rpc('cancel_appointment', { p_appointment: a.id }))).toBe('not_found');
    await ok(anna.db.rpc('cancel_appointment', { p_appointment: a.id, p_reason: 'Travelling' }));
    expect((await slots(guest(), cut.id, d, adam.id)).length).toBe(all.length);
    expect(await code(anna.db.rpc('cancel_appointment', { p_appointment: a.id }))).toBe('not_changeable');
  });

  it('enforces the cancellation window for customers, not for staff', async () => {
    const [slot] = await slots(guest(), cut.id, day(5), adam.id);
    const a = await ok<any>(book(anna.db, cut.id, slot.starts_at, { p_barber: adam.id }));
    sql(`update public.appointments set starts_at = now() + interval '3 hours', ends_at = now() + interval '4 hours' where id='${a.id}'`);
    expect(await code(anna.db.rpc('cancel_appointment', { p_appointment: a.id }))).toBe('too_late');
    expect(await code(anna.db.rpc('reschedule_appointment', { p_appointment: a.id, p_starts_at: slot.starts_at }))).toBe('too_late');
    await ok(admin.db.rpc('cancel_appointment', { p_appointment: a.id }));
  });

  it('caps the number of open bookings', async () => {
    const p = await user('Greedy');
    const list = await slots(guest(), cut.id, day(6), sofia.id);
    for (let i = 0; i < 5; i++) await ok(book(p.db, cut.id, list[i * 3].starts_at, { p_barber: sofia.id }));
    expect(await code(book(p.db, cut.id, list[15].starts_at, { p_barber: sofia.id }))).toBe('too_many_bookings');
  });
});

describe('children', () => {
  it('needs the parent\'s own child', async () => {
    const [slot] = await slots(guest(), kidsCut.id, day(7), sofia.id);
    expect(await code(book(anna.db, kidsCut.id, slot.starts_at))).toBe('child_required');
    const child = await ok<any>(anna.db.from('children').insert({ name: 'Leo', birth_year: 2020 }).select().single());
    expect(await code(book(ben.db, kidsCut.id, slot.starts_at, { p_child: child.id }))).toBe('child_not_found');
    expect(await ok(ben.db.from('children').select())).toEqual([]);
    const a = await ok<any>(book(anna.db, kidsCut.id, slot.starts_at, { p_child: child.id, p_promo: 'kids5' }));
    expect(a).toMatchObject({ child_name: 'Leo', price_cents: 1600, discount_cents: 500, total_cents: 1100 });
    expect(await code(anna.db.rpc('quote_promotion', { p_code: 'KIDS5', p_service: fade.id }))).toBe('promo_already_used');
    expect(await code(ben.db.rpc('quote_promotion', { p_code: 'KIDS5', p_service: cut.id }))).toBe('promo_wrong_service');
    expect(await code(ben.db.rpc('quote_promotion', { p_code: 'NOPE', p_service: cut.id }))).toBe('promo_invalid');
  });

  it('never exceeds max_uses under concurrency', async () => {
    await ok(admin.db.from('promotions').insert({ code: 'ONLY2', title: 'Two only', kind: 'fixed', value: 100, max_uses: 2 }));
    const people = await Promise.all(Array.from({ length: 6 }, (_, i) => user(`Promo ${i}`)));
    const list = await slots(guest(), cut.id, day(8), adam.id);
    const res = await Promise.all(people.map((p, i) => book(p.db, cut.id, list[i * 3].starts_at, { p_barber: adam.id, p_promo: 'ONLY2' })));
    expect(res.filter((r) => !r.error)).toHaveLength(2);
    expect(res.filter((r) => r.error?.message === 'promo_used_up')).toHaveLength(4);
    await ok(admin.db.from('promotions').delete().eq('code', 'ONLY2'));
  });
});

describe('access control', () => {
  it('ignores a role smuggled in at sign-up and refuses self-promotion', async () => {
    expect(await ok(anna.db.from('profiles').select('role').single())).toEqual({ role: 'customer' });
    expect((await anna.db.from('profiles').update({ role: 'admin' }).eq('id', anna.id)).error).toBeTruthy();
    expect(await code(anna.db.rpc('set_user_role', { p_user: anna.id, p_role: 'admin' }))).toBe('not_allowed');
  });

  it('keeps bookings private and unwritable except through the functions', async () => {
    const mine = await ok<any[]>(ben.db.from('appointments').select());
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((a) => a.customer_id === ben.id)).toBe(true);
    expect((await guest().from('appointments').select()).error).toBeTruthy();
    expect((await ben.db.from('appointments').update({ price_cents: 0 }).eq('id', mine[0].id)).error).toBeTruthy();
    expect((await ben.db.from('payments').insert({ appointment_id: mine[0].id, amount_cents: 1, method: 'cash' })).error).toBeTruthy();
    const inChair = await ok<any[]>(marcoUser.db.from('appointments').select());
    expect(inChair.length).toBeGreaterThan(0);
    expect(inChair.every((a) => a.barber_id === marco.id)).toBe(true);
  });

  it('blocks admin functions and catalogue edits for everyone else', async () => {
    for (const db of [anna.db, marcoUser.db]) {
      expect(await code(db.rpc('admin_dashboard'))).toBe('not_allowed');
      expect(await code(db.rpc('admin_customers'))).toBe('not_allowed');
      expect(await code(db.rpc('admin_report', { p_from: day(0), p_to: day(0) }))).toBe('not_allowed');
      await db.from('services').update({ price_cents: 1 }).eq('id', cut.id);
      expect((await db.from('services').insert({ name: 'x', category: 'men', duration_minutes: 30, price_cents: 1 })).error).toBeTruthy();
    }
    expect((await ok<any>(guest().from('services').select('price_cents').eq('id', cut.id).single())).price_cents).toBe(2800);
    expect((await anna.db.rpc('claim_push_batch')).error).toBeTruthy();
    expect((await guest().rpc('book_appointment', { p_service: cut.id, p_starts_at: new Date().toISOString() })).error).toBeTruthy();
  });

  it('keeps at least one admin', async () => {
    expect(await code(admin.db.rpc('set_user_role', { p_user: admin.id, p_role: 'customer' }))).toBe('last_admin');
    expect(await code(admin.db.rpc('delete_my_account'))).toBe('last_admin');
  });
});

describe('desk, payments and reports', () => {
  it('books a walk-in, takes payment, refunds, and reports it', async () => {
    const [slot] = await slots(admin.db, cut.id, day(10), adam.id, { p_staff: true });
    expect(await code(marcoUser.db.rpc('staff_book', { p_service: cut.id, p_starts_at: slot.starts_at, p_barber: adam.id, p_guest_name: 'X' }))).toBe('not_allowed');
    const a = await ok<any>(admin.db.rpc('staff_book', { p_service: cut.id, p_starts_at: slot.starts_at, p_barber: adam.id, p_guest_name: 'Walk In' }));
    expect(await code(admin.db.rpc('set_appointment_status', { p_appointment: a.id, p_status: 'completed' }))).toBe('not_started');
    sql(`update public.appointments set starts_at = now() - interval '50 minutes', ends_at = now() - interval '5 minutes' where id='${a.id}'`);
    await ok(admin.db.rpc('set_appointment_status', { p_appointment: a.id, p_status: 'completed' }));
    expect(await code(marcoUser.db.rpc('record_payment', { p_appointment: a.id, p_amount_cents: 100, p_method: 'cash' }))).toBe('not_found');
    expect(await code(admin.db.rpc('record_payment', { p_appointment: a.id, p_amount_cents: 2801, p_method: 'cash' }))).toBe('amount_invalid');
    await ok(admin.db.rpc('record_payment', { p_appointment: a.id, p_amount_cents: 2800, p_method: 'cash' }));
    await ok(admin.db.rpc('record_payment', { p_appointment: a.id, p_amount_cents: -300, p_method: 'cash' }));
    const today = sql(`select (now() at time zone 'Europe/Madrid')::date`);
    const r = await ok<any>(admin.db.rpc('admin_report', { p_from: today, p_to: today }));
    expect(r).toMatchObject({ revenue: 2500, refunds: 300, by_barber: [{ label: 'Adam Reyes', revenue: 2500 }] });
    expect(await ok(admin.db.rpc('admin_dashboard'))).toMatchObject({ today: 2500, unpaid: 300 });
    const found = await ok<any[]>(admin.db.rpc('admin_customers', { p_search: anna.email }));
    expect(found.map((c) => c.id)).toEqual([anna.id]);
    expect(await ok(admin.db.rpc('admin_customers', { p_search: '%_%' }))).toEqual([]);
  });

  it('compares a running day with last week up to the same time', async () => {
    const id = sql("select id from public.appointments order by created_at limit 1");
    // One minute either side of this time last week.
    sql(`insert into public.payments (appointment_id, amount_cents, method, paid_at) values
      ('${id}', 1000, 'cash', now() - interval '7 days 1 minute'), ('${id}', 400, 'cash', now() - interval '6 days 23 hours 55 minutes')`);
    const today = sql(`select (now() at time zone 'Europe/Madrid')::date`);
    const lastWeek = sql(`select (now() at time zone 'Europe/Madrid')::date - 7`);
    const all = Number(sql(`select sum(amount_cents) from public.payments where (paid_at at time zone 'Europe/Madrid')::date = '${lastWeek}'`));
    const running = await ok<any>(admin.db.rpc('admin_report', { p_from: today, p_to: today }));
    const board = await ok<any>(admin.db.rpc('admin_dashboard'));
    expect(running.revenue_before).toBe(1000);
    expect(board.today_before).toBe(1000);
    // A finished day is compared with the whole of the earlier one.
    const next = sql(`select '${lastWeek}'::date + 7 - 14`);
    sql(`insert into public.payments (appointment_id, amount_cents, method, paid_at) values ('${id}', 700, 'card', ('${next}'::date + time '23:30') at time zone 'Europe/Madrid')`);
    expect(await ok(admin.db.rpc('admin_report', { p_from: lastWeek, p_to: lastWeek }))).toMatchObject({ revenue: all, revenue_before: 700 });
    // Reports and dashboard must tell the same story about this month.
    const from = sql(`select date_trunc('month', '${today}'::date)::date`);
    const to = sql(`select (date_trunc('month', '${today}'::date) + interval '1 month')::date - 1`);
    const month = await ok<any>(admin.db.rpc('admin_report', { p_from: from, p_to: to }));
    const after = await ok<any>(admin.db.rpc('admin_dashboard'));
    expect([month.revenue, month.revenue_before]).toEqual([after.month, after.month_before]);
  });

  it('saves a barber atomically and rejects overlapping shifts', async () => {
    const base = { p_id: null, p_name: 'Test', p_title: '', p_bio: '', p_photo_url: null, p_active: false, p_service_ids: [cut.id] };
    expect(await code(admin.db.rpc('save_barber', { ...base, p_hours: [{ weekday: 1, starts: '09:00', ends: '13:00' }, { weekday: 1, starts: '12:00', ends: '15:00' }] }))).toBe('hours_invalid');
    const id = await ok<string>(admin.db.rpc('save_barber', { ...base, p_hours: [{ weekday: 1, starts: '09:00', ends: '13:00' }] }));
    expect((await ok<any[]>(service.from('barber_hours').select().eq('barber_id', id))).length).toBe(1);
    expect(await ok(guest().from('barbers').select().eq('id', id))).toEqual([]);
    sql(`delete from public.barbers where id='${id}'`);
  });
});

describe('notifications', () => {
  it('confirms to the customer, tells staff, reminds once, and queues each push once', async () => {
    const p = await user('Nora');
    await ok(p.db.rpc('save_push_token', { p_token: 'ExponentPushToken[nora]' }));
    const [slot] = await slots(guest(), cut.id, day(11), marco.id);
    const a = await ok<any>(book(p.db, cut.id, slot.starts_at, { p_barber: marco.id }));
    expect((await ok<any[]>(p.db.from('notifications').select())).map((n) => n.kind)).toEqual(['booked']);
    expect((await ok<any[]>(marcoUser.db.from('notifications').select().eq('appointment_id', a.id))).length).toBe(1);

    sql(`update public.appointments set starts_at = now() + interval '20 hours', ends_at = now() + interval '21 hours', created_at = now() - interval '2 hours' where id='${a.id}'`);
    sql('select private.send_reminders()'); sql('select private.send_reminders()');
    const kinds = (await ok<any[]>(p.db.from('notifications').select())).map((n) => n.kind).sort();
    expect(kinds).toEqual(['booked', 'reminder']);

    const runs = await Promise.all([1, 2, 3].map(() => ok<any[]>(service.rpc('claim_push_batch', { p_limit: 500 }))));
    expect(runs.flat().filter((n) => n.tokens.includes('ExponentPushToken[nora]'))).toHaveLength(2);
  });

  it('streams availability changes to guests without exposing bookings', async () => {
    const db = guest();
    const pinged = new Promise<any>((resolve, reject) => {
      let nudge: NodeJS.Timeout;
      const timer = setTimeout(() => { clearInterval(nudge); reject(new Error('no realtime event')); }, 45000);
      db.channel('t').on('postgres_changes', { event: '*', schema: 'public', table: 'availability_pings' }, (e) => {
        clearTimeout(timer); clearInterval(nudge); resolve(e.new);
      }).subscribe(async (s) => {
        if (s !== 'SUBSCRIBED') return;
        await new Promise((r) => setTimeout(r, 1500));
        const [slot] = await slots(guest(), cut.id, day(12), adam.id);
        await ok(book(ben.db, cut.id, slot.starts_at, { p_barber: adam.id }));
        expect(sql(`select count(*) from public.availability_pings where day = '${day(12)}'`)).toBe('1');
        // Right after a database reset, realtime says SUBSCRIBED before it follows changes.
        nudge = setInterval(() => sql(`update public.availability_pings set touched_at = clock_timestamp() where day = '${day(12)}'`), 2000);
      });
    });
    expect(Object.keys(await pinged).sort()).toEqual(['day', 'touched_at']);
    await db.removeAllChannels();
  }, 50000);
});

describe('account deletion', () => {
  it('removes the person, frees their slots and keeps the takings', async () => {
    const p = await user('Leaver');
    const list = await slots(guest(), cut.id, day(13), marco.id);
    const [past, next] = [await ok<any>(book(p.db, cut.id, list[0].starts_at, { p_barber: marco.id })), await ok<any>(book(p.db, cut.id, list[5].starts_at, { p_barber: marco.id }))];
    sql(`update public.appointments set starts_at = now() - interval '3 days', ends_at = now() - interval '3 days' + interval '45 min', status='completed' where id='${past.id}'`);
    await ok(marcoUser.db.rpc('record_payment', { p_appointment: past.id, p_amount_cents: 2800, p_method: 'card' }));
    await ok(p.db.rpc('delete_my_account'));
    const rows = await ok<any[]>(service.from('appointments').select().in('id', [past.id, next.id]).order('starts_at'));
    expect(rows[0]).toMatchObject({ customer_id: null, guest_name: 'Client supprimé', paid_cents: 2800 });
    expect(rows[1]).toMatchObject({ status: 'cancelled', customer_id: null });
    expect((await guest().auth.signInWithPassword({ email: p.email, password: 'correct-horse-9' })).error).toBeTruthy();
    expect(env.API_URL).toContain('127.0.0.1');
  });
});
