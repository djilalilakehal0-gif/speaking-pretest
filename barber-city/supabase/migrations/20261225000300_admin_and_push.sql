-- Barber City: management, reporting, reminders and push delivery.

create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_allowed'; end if;
end $$;

-- Saves a barber with their services and weekly shifts in one transaction.
-- p_hours: [{"weekday":1,"starts":"09:00","ends":"13:00"}, ...]
create function public.save_barber(
  p_id uuid, p_name text, p_title text, p_bio text, p_photo_url text, p_active boolean,
  p_service_ids uuid[], p_hours jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.require_admin();
  if p_id is null then
    insert into public.barbers (name, title, bio, photo_url, active, sort_order)
    values (trim(p_name), trim(p_title), trim(p_bio), p_photo_url, p_active,
      (select coalesce(max(sort_order), 0) + 1 from public.barbers))
    returning id into v_id;
  else
    update public.barbers set name = trim(p_name), title = trim(p_title), bio = trim(p_bio),
      photo_url = p_photo_url, active = p_active
    where id = p_id returning id into v_id;
    if not found then raise exception 'not_found'; end if;
  end if;
  delete from public.barber_services where barber_id = v_id;
  insert into public.barber_services (barber_id, service_id) select v_id, unnest(p_service_ids);
  delete from public.barber_hours where barber_id = v_id;
  begin
    insert into public.barber_hours (barber_id, weekday, starts, ends)
    select v_id, h.weekday, h.starts, h.ends
    from jsonb_to_recordset(p_hours) h(weekday smallint, starts time, ends time);
  exception when exclusion_violation or check_violation then
    raise exception 'hours_invalid';
  end;
  return v_id;
end $$;

create function public.set_user_role(p_user uuid, p_role public.user_role, p_barber uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_role = 'barber' and p_barber is null then raise exception 'barber_required'; end if;
  perform 1 from public.profiles where role = 'admin' order by id for update;
  if p_role <> 'admin' and not exists (select 1 from public.profiles where role = 'admin' and id <> p_user) then
    raise exception 'last_admin';
  end if;
  if exists (select 1 from public.profiles where barber_id = p_barber and id <> p_user) then
    raise exception 'barber_linked';
  end if;
  update public.profiles set role = p_role, barber_id = case when p_role = 'customer' then null else p_barber end
  where id = p_user;
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.admin_customers(p_search text default '', p_limit integer default 50, p_offset integer default 0, p_id uuid default null)
returns table (
  id uuid, full_name text, email text, phone text, role public.user_role, barber_id uuid, created_at timestamptz,
  visits integer, no_shows integer, upcoming integer, spent_cents bigint, last_visit timestamptz
) language plpgsql stable security definer set search_path = '' as $$
declare v_like text := '%' || replace(replace(replace(trim(p_search), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  perform private.require_admin();
  return query
  select p.id, p.full_name, u.email::text, p.phone, p.role, p.barber_id, p.created_at,
    (count(a.id) filter (where a.status = 'completed'))::integer,
    (count(a.id) filter (where a.status = 'no_show'))::integer,
    (count(a.id) filter (where a.status = 'confirmed' and a.starts_at > now()))::integer,
    coalesce(sum(a.paid_cents), 0)::bigint,
    max(a.starts_at) filter (where a.status = 'completed')
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.appointments a on a.customer_id = p.id
  where (p_id is null or p.id = p_id)
    and (p.full_name ilike v_like or u.email ilike v_like or coalesce(p.phone, '') ilike v_like)
  group by p.id, u.email
  order by p.created_at desc, p.id
  limit least(p_limit, 200) offset p_offset;
end $$;

create function private.revenue(p_from date, p_to date) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount_cents), 0)::bigint from public.payments
  where paid_at >= p_from::timestamp at time zone private.tz()
    and paid_at < (p_to + 1)::timestamp at time zone private.tz()
$$;

-- What the earlier period had taken. While the current one is still running, only the
-- same stretch counts: Friday noon is compared with last Friday up to noon.
create function private.revenue_before(p_from date, p_to date, p_prev_from date, p_prev_to date) returns bigint
language sql stable security definer set search_path = '' as $$
  with clock as (select now() at time zone private.tz() as t)
  select coalesce(sum(p.amount_cents), 0)::bigint from public.payments p, clock
  where p.paid_at >= p_prev_from::timestamp at time zone private.tz()
    and p.paid_at < (case when clock.t < (p_to + 1)::timestamp
      then least(p_prev_from::timestamp + (clock.t - p_from::timestamp), (p_prev_to + 1)::timestamp)
      else (p_prev_to + 1)::timestamp end) at time zone private.tz()
$$;

-- Weeks start on Monday. Each figure comes with the same stretch of the previous
-- period, so a Tuesday is compared with last week's Monday and Tuesday.
create function public.admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  d date := private.shop_today();
  w date := date_trunc('week', d)::date;
  m date := date_trunc('month', d)::date;
  pm date := (date_trunc('month', d) - interval '1 month')::date;
begin
  perform private.require_admin();
  return jsonb_build_object(
    'today', private.revenue(d, d), 'today_before', private.revenue_before(d, d, d - 7, d - 7),
    'week', private.revenue(w, d), 'week_before', private.revenue_before(w, w + 6, w - 7, w - 1),
    'month', private.revenue(m, d), 'month_before', private.revenue_before(m, (m + interval '1 month')::date - 1, pm, m - 1),
    'customers', (select count(*) from public.profiles where role = 'customer'),
    'customers_new', (select count(*) from public.profiles where role = 'customer'
      and created_at >= m::timestamp at time zone private.tz()),
    'appointments', (select count(*) from public.appointments where status <> 'cancelled'),
    'appointments_upcoming', (select count(*) from public.appointments where status = 'confirmed' and starts_at > now()),
    'unpaid', (select coalesce(sum(total_cents - paid_cents), 0) from public.appointments where status = 'completed'),
    'daily', (select jsonb_agg(jsonb_build_object('day', g::date, 'revenue', private.revenue(g::date, g::date)) order by g)
      from generate_series(d - 6, d, interval '1 day') g)
  );
end $$;

create function public.admin_report(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  tz text := private.tz();
  t0 timestamptz := p_from::timestamp at time zone tz;
  t1 timestamptz := (p_to + 1)::timestamp at time zone tz;
  span integer := p_to - p_from + 1;
  whole_month boolean := p_from = date_trunc('month', p_from)::date and p_to = (p_from + interval '1 month')::date - 1;
  -- A day is compared with the same weekday, a month with the calendar month before.
  prev date := case when span = 1 then p_from - 7 when whole_month then (p_from - interval '1 month')::date else p_from - span end;
begin
  perform private.require_admin();
  if span not between 1 and 400 then raise exception 'range_invalid'; end if;
  return (
    with appts as (
      select * from public.appointments where starts_at >= t0 and starts_at < t1
    ), pays as (
      select p.amount_cents, p.method, (p.paid_at at time zone tz)::date as day, a.barber_name, a.service_name, a.category
      from public.payments p join public.appointments a on a.id = p.appointment_id
      where p.paid_at >= t0 and p.paid_at < t1
    ), per_day as (
      select day, sum(amount_cents) s from pays group by day
    ), appt_day as (
      select (starts_at at time zone tz)::date as day, count(*) n from appts where status <> 'cancelled' group by 1
    )
    select jsonb_build_object(
      'revenue', (select coalesce(sum(amount_cents), 0) from pays),
      'revenue_before', private.revenue_before(p_from, p_to, prev, case when span = 1 then prev else p_from - 1 end),
      'refunds', (select coalesce(-sum(amount_cents), 0) from pays where amount_cents < 0),
      'discounts', (select coalesce(sum(discount_cents), 0) from appts where status = 'completed'),
      'completed', (select count(*) from appts where status = 'completed'),
      'confirmed', (select count(*) from appts where status = 'confirmed'),
      'cancelled', (select count(*) from appts where status = 'cancelled'),
      'no_show', (select count(*) from appts where status = 'no_show'),
      'average_ticket', (select coalesce(round(avg(total_cents)), 0) from appts where status = 'completed'),
      'new_customers', (select count(*) from public.profiles where role = 'customer' and created_at >= t0 and created_at < t1),
      'daily', (select jsonb_agg(jsonb_build_object('day', g::date, 'revenue', coalesce(p.s, 0), 'appointments', coalesce(n.n, 0)) order by g)
        from generate_series(p_from, p_to, interval '1 day') g
        left join per_day p on p.day = g::date left join appt_day n on n.day = g::date),
      'by_barber', (select coalesce(jsonb_agg(x order by x.revenue desc), '[]') from
        (select barber_name as label, sum(amount_cents) as revenue from pays group by 1) x),
      'by_service', (select coalesce(jsonb_agg(x order by x.revenue desc), '[]') from
        (select service_name as label, sum(amount_cents) as revenue from pays group by 1) x),
      'by_method', (select coalesce(jsonb_agg(x order by x.revenue desc), '[]') from
        (select method as label, sum(amount_cents) as revenue from pays group by 1) x),
      'by_category', (select coalesce(jsonb_agg(x order by x.revenue desc), '[]') from
        (select category as label, sum(amount_cents) as revenue from pays group by 1) x)
    )
  );
end $$;

-- Sends an offer to customers who opted in. Returns how many were reached.
create function public.announce_promotion(p_promotion uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare v public.promotions; n integer;
begin
  perform private.require_admin();
  select * into v from public.promotions where id = p_promotion and active;
  if not found then raise exception 'not_found'; end if;
  insert into public.notifications (user_id, kind, title, body)
  select id, 'offer', v.title, trim(v.description || ' Use code ' || v.code || '.')
  from public.profiles where role = 'customer' and offers_enabled;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------------------------------------------------------------- reminders and push

create function private.send_reminders() returns void
language sql security definer set search_path = '' as $$
  with due as (
    update public.appointments a set reminded_at = now()
    from public.profiles p
    where p.id = a.customer_id and p.reminders_enabled
      and a.status = 'confirmed' and a.reminded_at is null and a.starts_at > now()
      and a.starts_at <= now() + (select make_interval(hours => reminder_hours) from public.shop_settings)
      -- someone who booked an hour ago does not need reminding yet
      and a.created_at < now() - interval '1 hour'
    returning a.*
  )
  insert into public.notifications (user_id, kind, title, body, appointment_id)
  select customer_id, 'reminder', 'Your appointment is coming up',
    format('%s with %s, %s.', service_name, barber_name, private.when_text(starts_at)), id
  from due
$$;

-- Called by the push-dispatch edge function (service role). Each notification is
-- claimed once, even if two runs overlap.
create function public.claim_push_batch(p_limit integer default 100)
returns table (notification_id uuid, tokens text[], title text, body text, appointment_id uuid)
language sql security definer set search_path = '' as $$
  with picked as (
    select n.id from public.notifications n
    where n.push_claimed_at is null and n.created_at > now() - interval '1 day'
    order by n.created_at limit least(p_limit, 500) for update skip locked
  ), claimed as (
    update public.notifications n set push_claimed_at = now() from picked where n.id = picked.id returning n.*
  )
  select c.id, array_agg(t.token), c.title, c.body, c.appointment_id
  from claimed c join public.push_tokens t on t.user_id = c.user_id
  group by c.id, c.title, c.body, c.appointment_id
$$;

create function public.drop_push_tokens(p_tokens text[]) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = any (p_tokens)
$$;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Needs two Vault secrets (see README): push_function_url and push_function_secret.
-- Without them in-app notifications still work and this does nothing.
create function private.dispatch_push() returns void
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_secret text;
begin
  if not exists (select 1 from public.notifications where push_claimed_at is null and created_at > now() - interval '1 day') then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_function_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_function_secret';
  if v_url is null or v_secret is null then return; end if;
  perform net.http_post(url := v_url, body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-push-secret', v_secret));
end $$;

select cron.schedule('barber-city-reminders', '*/5 * * * *', 'select private.send_reminders()');
select cron.schedule('barber-city-push', '* * * * *', 'select private.dispatch_push()');

-- ---------------------------------------------------------------- who may call what

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- helpers used inside row-level security policies
grant execute on function private.is_admin(), private.my_barber_id(), private.manages_barber(uuid),
  private.serves_customer(uuid), private.tz(), private.shop_today() to anon, authenticated;

-- guests can browse before signing up
grant execute on function
  public.available_slots(uuid, date, uuid, uuid, boolean),
  public.available_days(uuid, date, integer, uuid, uuid, boolean),
  public.quote_promotion(text, uuid)
to anon, authenticated;

grant execute on function
  public.book_appointment(uuid, timestamptz, uuid, uuid, text, text),
  public.staff_book(uuid, timestamptz, uuid, text, text, text, uuid),
  public.reschedule_appointment(uuid, timestamptz, uuid),
  public.cancel_appointment(uuid, text),
  public.set_appointment_status(uuid, public.appointment_status),
  public.record_payment(uuid, integer, public.payment_method),
  public.save_push_token(text), public.remove_push_token(text), public.delete_my_account(),
  public.save_barber(uuid, text, text, text, text, boolean, uuid[], jsonb),
  public.set_user_role(uuid, public.user_role, uuid),
  public.admin_customers(text, integer, integer, uuid),
  public.admin_dashboard(), public.admin_report(date, date), public.announce_promotion(uuid)
to authenticated;

grant execute on function public.claim_push_batch(integer), public.drop_push_tokens(text[]) to service_role;
