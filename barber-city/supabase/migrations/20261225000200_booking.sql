-- Barber City: the booking engine. Every rule lives here, so no client can skip one.
-- Functions raise short machine-readable codes ('slot_taken'); the app words them.

-- ---------------------------------------------------------------- availability

create function private.slots(
  p_service uuid, p_day date, p_barber uuid, p_exclude uuid, p_staff boolean
) returns table (starts_at timestamptz, barber_id uuid)
language sql stable security definer set search_path = '' as $$
  with cfg as (
    select timezone tz, make_interval(mins => slot_minutes) step,
      now() + case when p_staff then interval '0' else make_interval(mins => min_notice_minutes) end earliest,
      (now() at time zone timezone)::date today, max_advance_days
    from public.shop_settings
  ), svc as (
    select make_interval(mins => duration_minutes) len from public.services
    where id = p_service and (active or p_exclude is not null)
  ), shifts as (
    select bh.barber_id, greatest(bh.starts, h.opens) st, least(bh.ends, h.closes) en
    from public.barber_hours bh
    join public.barbers b on b.id = bh.barber_id and b.active
    join public.barber_services bs on bs.barber_id = bh.barber_id and bs.service_id = p_service
    join public.business_hours h on h.weekday = bh.weekday and not h.closed
    where bh.weekday = extract(dow from p_day)
      and (p_barber is null or bh.barber_id = p_barber)
      and not exists (select 1 from public.closures c where p_day between c.starts_on and c.ends_on)
  )
  select g.t, s.barber_id
  from cfg, svc, shifts s,
    lateral generate_series(
      (p_day + s.st) at time zone cfg.tz, ((p_day + s.en) at time zone cfg.tz) - svc.len, cfg.step
    ) g(t)
  where s.en > s.st
    and g.t >= cfg.earliest
    and p_day <= cfg.today + cfg.max_advance_days
    and not exists (
      select 1 from public.appointments a
      where a.barber_id = s.barber_id and a.status in ('confirmed', 'completed')
        and a.id is distinct from p_exclude
        and tstzrange(a.starts_at, a.ends_at) && tstzrange(g.t, g.t + svc.len)
    )
    and not exists (
      select 1 from public.barber_time_off o
      where o.barber_id = s.barber_id
        and tstzrange(o.starts_at, o.ends_at) && tstzrange(g.t, g.t + svc.len)
    )
$$;

create function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('barber', 'admin'))
$$;

-- Moving a booking ignores the time it occupies now, but only for its owner or staff.
create function private.movable(p_appointment uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.appointments
  where id = p_appointment and (customer_id = (select auth.uid()) or private.manages_barber(barber_id))
$$;

create function public.available_slots(
  p_service uuid, p_day date, p_barber uuid default null, p_appointment uuid default null, p_staff boolean default false
) returns table (starts_at timestamptz, barber_id uuid)
language sql stable security definer set search_path = '' as $$
  select * from private.slots(
    p_service, p_day, p_barber, private.movable(p_appointment), p_staff and private.is_staff()
  ) order by 1, 2
$$;

create function public.available_days(
  p_service uuid, p_from date, p_days integer, p_barber uuid default null, p_appointment uuid default null, p_staff boolean default false
) returns table (day date, open_slots integer)
language sql stable security definer set search_path = '' as $$
  select d::date, (
    select count(distinct s.starts_at)::integer
    from private.slots(p_service, d::date, p_barber, private.movable(p_appointment), p_staff and private.is_staff()) s
  )
  from generate_series(p_from, p_from + least(greatest(p_days, 1), 62) - 1, interval '1 day') d
$$;

-- ---------------------------------------------------------------- messages

create function private.when_text(p_at timestamptz) returns text
language sql stable set search_path = '' as $$
  select to_char(p_at at time zone private.tz(), 'Dy FMDD Mon "at" HH24:MI')
$$;

create function private.notify(p_user uuid, p_kind text, p_title text, p_body text, p_appointment uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, appointment_id)
  select p_user, p_kind, p_title, p_body, p_appointment where p_user is not null
$$;

-- The barber in the chair and the admins, except whoever just did it.
create function private.notify_staff(p_barber uuid, p_kind text, p_title text, p_body text, p_appointment uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, appointment_id)
  select id, p_kind, p_title, p_body, p_appointment from public.profiles
  where (role = 'admin' or (role = 'barber' and barber_id = p_barber))
    and id is distinct from (select auth.uid())
$$;

-- ---------------------------------------------------------------- offers

create function private.check_promotion(p_code text, p_service public.services, p_customer uuid)
returns public.promotions language plpgsql security definer set search_path = '' as $$
declare v public.promotions;
begin
  select * into v from public.promotions where code = upper(trim(p_code)) and active;
  if not found or v.starts_on > private.shop_today() then raise exception 'promo_invalid'; end if;
  if v.ends_on < private.shop_today() then raise exception 'promo_expired'; end if;
  if v.category is not null and v.category <> p_service.category then raise exception 'promo_wrong_service'; end if;
  if v.max_uses is not null and v.max_uses <= (
    select count(*) from public.appointments where promotion_id = v.id and status <> 'cancelled'
  ) then raise exception 'promo_used_up'; end if;
  if v.once_per_customer and p_customer is not null and exists (
    select 1 from public.appointments
    where promotion_id = v.id and customer_id = p_customer and status <> 'cancelled'
  ) then raise exception 'promo_already_used'; end if;
  return v;
end $$;

create function private.discount(p public.promotions, p_price integer) returns integer
language sql immutable set search_path = '' as $$
  select case when p.id is null then 0
    when p.kind = 'percent' then round(p_price * p.value / 100.0)::integer
    else least(p.value, p_price) end
$$;

create function public.quote_promotion(p_code text, p_service uuid)
returns table (title text, discount_cents integer)
language plpgsql stable security definer set search_path = '' as $$
declare v_service public.services; v_promo public.promotions;
begin
  select * into v_service from public.services where id = p_service and active;
  if not found then raise exception 'service_unavailable'; end if;
  v_promo := private.check_promotion(p_code, v_service, (select auth.uid()));
  return query select v_promo.title, private.discount(v_promo, v_service.price_cents);
end $$;

-- ---------------------------------------------------------------- booking

create function private.pick_barber(
  p_service uuid, p_barber uuid, p_starts timestamptz, p_exclude uuid, p_staff boolean
) returns uuid language sql stable security definer set search_path = '' as $$
  -- "Any barber" goes to whoever has the lightest day.
  select s.barber_id
  from private.slots(p_service, (p_starts at time zone private.tz())::date, p_barber, p_exclude, p_staff) s
  join public.barbers b on b.id = s.barber_id
  where s.starts_at = p_starts
  order by (
    select count(*) from public.appointments a
    where a.barber_id = s.barber_id and a.status in ('confirmed', 'completed')
      and (a.starts_at at time zone private.tz())::date = (p_starts at time zone private.tz())::date
  ), b.sort_order, b.id
  limit 1
$$;

create function private.create_appointment(
  p_customer uuid, p_guest_name text, p_guest_phone text, p_child uuid, p_service uuid,
  p_barber uuid, p_starts timestamptz, p_promo text, p_note text, p_staff boolean
) returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_service public.services; v_promo public.promotions; v_barber public.barbers;
  v_child public.children; v_row public.appointments;
begin
  select * into v_service from public.services where id = p_service and active;
  if not found then raise exception 'service_unavailable'; end if;

  if p_child is not null then
    select * into v_child from public.children where id = p_child and parent_id = p_customer;
    if not found then raise exception 'child_not_found'; end if;
    if v_service.category <> 'children' then raise exception 'child_wrong_service'; end if;
  elsif v_service.category = 'children' and not p_staff then
    raise exception 'child_required';
  end if;

  if nullif(trim(p_promo), '') is not null then
    -- serialise uses of one code so max_uses cannot be overrun
    perform 1 from public.promotions where code = upper(trim(p_promo)) for update;
    v_promo := private.check_promotion(p_promo, v_service, p_customer);
  end if;

  select * into v_barber from public.barbers
  where id = private.pick_barber(p_service, p_barber, p_starts, null, p_staff);
  if not found then raise exception 'slot_taken'; end if;

  begin
    insert into public.appointments (
      customer_id, guest_name, guest_phone, child_id, child_name, barber_id, service_id,
      service_name, barber_name, category, starts_at, ends_at, price_cents, discount_cents, promotion_id, note
    ) values (
      p_customer, nullif(trim(p_guest_name), ''), nullif(trim(p_guest_phone), ''), v_child.id, v_child.name,
      v_barber.id, v_service.id, v_service.name, v_barber.name, v_service.category, p_starts,
      p_starts + make_interval(mins => v_service.duration_minutes), v_service.price_cents,
      private.discount(v_promo, v_service.price_cents), v_promo.id, nullif(trim(p_note), '')
    ) returning * into v_row;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;
  return v_row;
end $$;

create function public.book_appointment(
  p_service uuid, p_starts_at timestamptz, p_barber uuid default null, p_child uuid default null,
  p_promo text default null, p_note text default null
) returns public.appointments language plpgsql security definer set search_path = '' as $$
declare v_me public.profiles; v_row public.appointments;
begin
  -- the lock makes the active-bookings limit and once-per-customer offers race-free
  select * into v_me from public.profiles where id = (select auth.uid()) for update;
  if not found then raise exception 'not_signed_in'; end if;
  if (select count(*) from public.appointments where customer_id = v_me.id and status = 'confirmed' and starts_at > now())
     >= (select max_active_bookings from public.shop_settings) then
    raise exception 'too_many_bookings';
  end if;

  v_row := private.create_appointment(v_me.id, null, null, p_child, p_service, p_barber, p_starts_at, p_promo, p_note, false);
  perform private.notify(v_me.id, 'booked', 'Booking confirmed',
    format('%s with %s, %s.', v_row.service_name, v_row.barber_name, private.when_text(v_row.starts_at)), v_row.id);
  perform private.notify_staff(v_row.barber_id, 'booked', 'New booking',
    format('%s: %s with %s, %s.', coalesce(nullif(v_me.full_name, ''), 'A customer'), v_row.service_name, v_row.barber_name,
      private.when_text(v_row.starts_at)), v_row.id);
  return v_row;
end $$;

-- Phone and walk-in bookings taken at the desk.
create function public.staff_book(
  p_service uuid, p_starts_at timestamptz, p_barber uuid, p_guest_name text,
  p_guest_phone text default null, p_note text default null, p_customer uuid default null
) returns public.appointments language plpgsql security definer set search_path = '' as $$
declare v_row public.appointments;
begin
  if not private.manages_barber(p_barber) then raise exception 'not_allowed'; end if;
  if p_customer is null and nullif(trim(p_guest_name), '') is null then raise exception 'name_required'; end if;
  if p_customer is not null and not (private.is_admin() or private.serves_customer(p_customer)) then
    raise exception 'not_allowed';
  end if;
  v_row := private.create_appointment(p_customer, p_guest_name, p_guest_phone, null, p_service, p_barber, p_starts_at, null, p_note, true);
  perform private.notify(p_customer, 'booked', 'Booking confirmed',
    format('%s with %s, %s.', v_row.service_name, v_row.barber_name, private.when_text(v_row.starts_at)), v_row.id);
  perform private.notify_staff(v_row.barber_id, 'booked', 'New booking',
    format('%s: %s with %s, %s.', coalesce(v_row.guest_name, 'A customer'), v_row.service_name, v_row.barber_name,
      private.when_text(v_row.starts_at)), v_row.id);
  return v_row;
end $$;

-- Loads and locks a booking the caller may change, applying the cut-off to customers.
create function private.lock_changeable(p_appointment uuid) returns public.appointments
language plpgsql security definer set search_path = '' as $$
declare v public.appointments;
begin
  select * into v from public.appointments where id = p_appointment for update;
  if not found or not (coalesce(v.customer_id = (select auth.uid()), false) or private.manages_barber(v.barber_id)) then
    raise exception 'not_found';
  end if;
  if v.status <> 'confirmed' then raise exception 'not_changeable'; end if;
  if not private.manages_barber(v.barber_id)
     and now() > v.starts_at - (select make_interval(hours => cancel_window_hours) from public.shop_settings) then
    raise exception 'too_late';
  end if;
  return v;
end $$;

create function public.reschedule_appointment(p_appointment uuid, p_starts_at timestamptz, p_barber uuid default null)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare v_old public.appointments; v_row public.appointments; v_barber public.barbers; v_staff boolean; v_len interval;
begin
  v_old := private.lock_changeable(p_appointment);
  v_staff := private.manages_barber(v_old.barber_id);
  select * into v_barber from public.barbers
  where id = private.pick_barber(v_old.service_id, p_barber, p_starts_at, v_old.id, v_staff);
  if not found then raise exception 'slot_taken'; end if;
  -- a barber may move a booking within their own chair, not into a colleague's
  if v_staff and v_old.customer_id is distinct from (select auth.uid()) and not private.manages_barber(v_barber.id) then
    raise exception 'not_allowed';
  end if;
  select make_interval(mins => duration_minutes) into v_len from public.services where id = v_old.service_id;
  begin
    update public.appointments set starts_at = p_starts_at, ends_at = p_starts_at + v_len,
      barber_id = v_barber.id, barber_name = v_barber.name, reminded_at = null
    where id = v_old.id returning * into v_row;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;
  perform private.notify(v_row.customer_id, 'rescheduled', 'Booking moved',
    format('%s with %s is now %s.', v_row.service_name, v_row.barber_name, private.when_text(v_row.starts_at)), v_row.id);
  perform private.notify_staff(v_row.barber_id, 'rescheduled', 'Booking moved',
    format('%s with %s: %s, was %s.', v_row.service_name, v_row.barber_name,
      private.when_text(v_row.starts_at), private.when_text(v_old.starts_at)), v_row.id);
  if v_old.barber_id <> v_row.barber_id then
    perform private.notify(p.id, 'cancelled', 'Booking moved to a colleague',
      format('%s, %s is now with %s.', v_row.service_name, private.when_text(v_old.starts_at), v_row.barber_name), null)
    from public.profiles p where p.role = 'barber' and p.barber_id = v_old.barber_id;
  end if;
  return v_row;
end $$;

create function public.cancel_appointment(p_appointment uuid, p_reason text default null)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare v public.appointments;
begin
  v := private.lock_changeable(p_appointment);
  if v.paid_cents > 0 then raise exception 'refund_first'; end if;
  update public.appointments set status = 'cancelled', cancelled_at = now(), cancel_reason = nullif(trim(p_reason), '')
  where id = v.id returning * into v;
  perform private.notify(v.customer_id, 'cancelled', 'Booking cancelled',
    format('%s with %s, %s, is cancelled.', v.service_name, v.barber_name, private.when_text(v.starts_at)), v.id);
  perform private.notify_staff(v.barber_id, 'cancelled', 'Booking cancelled',
    format('%s with %s, %s. The time is open again.', v.service_name, v.barber_name, private.when_text(v.starts_at)), v.id);
  return v;
end $$;

-- ---------------------------------------------------------------- at the chair

create function public.set_appointment_status(p_appointment uuid, p_status public.appointment_status)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare v public.appointments;
begin
  select * into v from public.appointments where id = p_appointment for update;
  if not found or not private.manages_barber(v.barber_id) then raise exception 'not_found'; end if;
  if p_status = 'cancelled' or v.status = 'cancelled' then raise exception 'not_changeable'; end if;
  if p_status = 'no_show' and v.starts_at > now() then raise exception 'not_started'; end if;
  if p_status = 'completed' and v.starts_at > now() + interval '30 minutes' then raise exception 'not_started'; end if;
  if p_status = 'no_show' and v.paid_cents > 0 then raise exception 'refund_first'; end if;
  begin
    update public.appointments set status = p_status where id = v.id returning * into v;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;
  return v;
end $$;

-- Positive amount = payment, negative = refund (admins only).
create function public.record_payment(p_appointment uuid, p_amount_cents integer, p_method public.payment_method)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare v public.appointments;
begin
  select * into v from public.appointments where id = p_appointment for update;
  if not found or not private.manages_barber(v.barber_id) then raise exception 'not_found'; end if;
  if p_amount_cents < 0 and not private.is_admin() then raise exception 'not_allowed'; end if;
  if p_amount_cents > 0 and v.status in ('cancelled', 'no_show') then raise exception 'not_changeable'; end if;
  if coalesce(p_amount_cents, 0) = 0 or v.paid_cents + p_amount_cents not between 0 and v.total_cents then
    raise exception 'amount_invalid';
  end if;
  insert into public.payments (appointment_id, amount_cents, method, recorded_by)
  values (v.id, p_amount_cents, p_method, (select auth.uid()));
  update public.appointments set paid_cents = paid_cents + p_amount_cents where id = v.id returning * into v;
  return v;
end $$;

-- ---------------------------------------------------------------- account

create function public.save_push_token(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not_signed_in'; end if;
  -- a phone belongs to whoever signed in on it last
  insert into public.push_tokens (token, user_id) values (p_token, (select auth.uid()))
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end $$;

create function public.remove_push_token(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = p_token and user_id = (select auth.uid())
$$;

-- In-app account deletion (required by the App Store and Google Play). Takings stay
-- in the books, but with nothing left that identifies the person.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := (select auth.uid()); v public.appointments;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  if private.is_admin() then
    perform 1 from public.profiles where role = 'admin' order by id for update;
    if (select count(*) from public.profiles where role = 'admin') = 1 then raise exception 'last_admin'; end if;
  end if;
  for v in select * from public.appointments
    where customer_id = v_me and status = 'confirmed' and starts_at > now() and paid_cents = 0
  loop
    update public.appointments set status = 'cancelled', cancelled_at = now(), cancel_reason = 'Account deleted' where id = v.id;
    perform private.notify_staff(v.barber_id, 'cancelled', 'Booking cancelled',
      format('%s with %s, %s. The time is open again.', v.service_name, v.barber_name, private.when_text(v.starts_at)), v.id);
  end loop;
  update public.appointments set guest_name = 'Deleted customer', guest_phone = null, child_name = null, note = null
  where customer_id = v_me;
  delete from auth.users where id = v_me;
end $$;
