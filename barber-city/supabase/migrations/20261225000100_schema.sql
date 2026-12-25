-- Barber City: tables, constraints and row-level security.
-- Money is stored in minor units (cents). Times are timestamptz; "shop days" are
-- always computed in shop_settings.timezone.

create extension if not exists btree_gist with schema extensions;

create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

create type public.user_role as enum ('customer', 'barber', 'admin');
create type public.service_category as enum ('men', 'children');
create type public.appointment_status as enum ('confirmed', 'completed', 'cancelled', 'no_show');
create type public.payment_method as enum ('cash', 'card', 'transfer');
create type public.discount_kind as enum ('percent', 'fixed');

-- ---------------------------------------------------------------- shop

create table public.shop_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null default 'Barber City' check (length(trim(name)) between 1 and 80),
  address text,
  phone text,
  timezone text not null default 'Europe/Madrid',
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  slot_minutes smallint not null default 15 check (slot_minutes in (5, 10, 15, 20, 30, 60)),
  min_notice_minutes integer not null default 60 check (min_notice_minutes between 0 and 10080),
  max_advance_days integer not null default 45 check (max_advance_days between 1 and 180),
  cancel_window_hours integer not null default 4 check (cancel_window_hours between 0 and 168),
  reminder_hours integer not null default 24 check (reminder_hours between 1 and 72),
  max_active_bookings integer not null default 5 check (max_active_bookings between 1 and 20)
);
insert into public.shop_settings default values;

create function private.check_timezone() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'invalid_timezone';
  end if;
  return new;
end $$;
create trigger check_timezone before insert or update of timezone on public.shop_settings
  for each row execute function private.check_timezone();

create table public.business_hours (
  weekday smallint primary key check (weekday between 0 and 6), -- 0 = Sunday
  opens time not null default '09:00',
  closes time not null default '20:00',
  closed boolean not null default false,
  check (closes > opens)
);
insert into public.business_hours (weekday, closed) select d, d = 0 from generate_series(0, 6) d;

create table public.closures (
  id uuid primary key default gen_random_uuid(),
  starts_on date not null,
  ends_on date not null,
  reason text,
  check (ends_on >= starts_on)
);

-- ---------------------------------------------------------------- catalogue

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  description text not null default '',
  category public.service_category not null,
  duration_minutes smallint not null check (duration_minutes between 5 and 480),
  price_cents integer not null check (price_cents >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  title text not null default '',
  bio text not null default '',
  photo_url text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.barber_services (
  barber_id uuid not null references public.barbers on delete cascade,
  service_id uuid not null references public.services on delete cascade,
  primary key (barber_id, service_id)
);
create index on public.barber_services (service_id);

create table public.barber_hours (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  starts time not null,
  ends time not null,
  check (ends > starts),
  -- two shifts on one day are allowed (a lunch break), overlapping ones are not
  exclude using gist (
    barber_id with =, weekday with =,
    tsrange('2000-01-01'::date + starts, '2000-01-01'::date + ends) with &&
  )
);

create table public.barber_time_off (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  check (ends_at > starts_at)
);
create index on public.barber_time_off (barber_id, starts_at);

-- ---------------------------------------------------------------- people

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '' check (length(full_name) <= 80),
  phone text check (phone is null or phone ~ '^\+?[0-9 ().-]{6,24}$'),
  role public.user_role not null default 'customer',
  barber_id uuid unique references public.barbers on delete set null,
  reminders_enabled boolean not null default true,
  offers_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  birth_year smallint not null check (birth_year between 2000 and 2100),
  notes text check (length(notes) <= 300),
  created_at timestamptz not null default now()
);
create index on public.children (parent_id);

create table public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[.+\]$'),
  user_id uuid not null references public.profiles on delete cascade,
  updated_at timestamptz not null default now()
);
create index on public.push_tokens (user_id);

-- ---------------------------------------------------------------- offers

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,20}$'),
  title text not null check (length(trim(title)) between 1 and 80),
  description text not null default '',
  kind public.discount_kind not null,
  value integer not null check (value > 0),       -- percent, or cents when fixed
  category public.service_category,               -- null = every service
  starts_on date not null default current_date,
  ends_on date,
  max_uses integer check (max_uses > 0),
  once_per_customer boolean not null default true,
  featured boolean not null default true,         -- shown in the app; otherwise code only
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind = 'fixed' or value <= 100),
  check (ends_on is null or ends_on >= starts_on)
);

-- ---------------------------------------------------------------- appointments

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  customer_id uuid references public.profiles on delete set null,  -- null = walk-in
  guest_name text,
  guest_phone text,
  child_id uuid references public.children on delete set null,
  child_name text,
  barber_id uuid not null references public.barbers,
  service_id uuid not null references public.services,
  -- what was agreed at booking time, so later catalogue edits never rewrite history
  service_name text not null,
  barber_name text not null,
  category public.service_category not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'confirmed',
  price_cents integer not null check (price_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents between 0 and price_cents),
  total_cents integer not null generated always as (price_cents - discount_cents) stored,
  paid_cents integer not null default 0,
  promotion_id uuid references public.promotions on delete set null,
  note text check (length(note) <= 500),
  cancel_reason text check (length(cancel_reason) <= 300),
  cancelled_at timestamptz,
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- The guarantee against double bookings: Postgres itself refuses overlapping rows,
  -- however many people press "Book" at the same moment.
  constraint appointments_no_overlap exclude using gist (
    barber_id with =, tstzrange(starts_at, ends_at) with &&
  ) where (status in ('confirmed', 'completed'))
);
create index on public.appointments (customer_id, starts_at desc);
create index on public.appointments (starts_at);
create index on public.appointments (promotion_id) where promotion_id is not null;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments,
  amount_cents integer not null check (amount_cents <> 0),   -- negative = refund
  method public.payment_method not null,
  recorded_by uuid references public.profiles on delete set null,
  paid_at timestamptz not null default now()
);
create index on public.payments (paid_at);
create index on public.payments (appointment_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('booked', 'rescheduled', 'cancelled', 'reminder', 'offer')),
  title text not null,
  body text not null,
  appointment_id uuid references public.appointments on delete cascade,
  read_at timestamptz,
  push_claimed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);
create index on public.notifications (created_at) where push_claimed_at is null;

-- A row per day that is touched whenever that day's bookings change. Everyone may
-- listen to it, so open time pickers refresh live without exposing whose booking it was.
create table public.availability_pings (
  day date primary key,
  touched_at timestamptz not null default now()
);
-- One row, touched when the menu, team, offers or hours change, for the same reason:
-- a hidden service leaves a guest's view silently, so its own change can't reach them.
create table public.shop_pings (
  id boolean primary key default true check (id),
  touched_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- who am I

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;

create function private.my_barber_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select barber_id from public.profiles where id = (select auth.uid()) and role in ('barber', 'admin')
$$;

-- Admins manage every booking; a barber only the ones in their own chair.
create function private.manages_barber(p_barber uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() or coalesce(private.my_barber_id() = p_barber, false)
$$;

create function private.serves_customer(p_customer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.appointments
    where customer_id = p_customer and barber_id = private.my_barber_id()
  )
$$;

create function private.tz() returns text
language sql stable security definer set search_path = '' as $$
  select timezone from public.shop_settings
$$;

create function private.shop_today() returns date
language sql stable security definer set search_path = '' as $$
  select (now() at time zone private.tz())::date
$$;

-- ---------------------------------------------------------------- triggers

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_phone text := nullif(trim(new.raw_user_meta_data ->> 'phone'), '');
begin
  -- role is never read from metadata: that object is written by the client
  insert into public.profiles (id, full_name, phone) values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 80),
    case when v_phone ~ '^\+?[0-9 ().-]{6,24}$' then v_phone end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.ping_availability() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.availability_pings (day)
  select distinct (t at time zone private.tz())::date
  from unnest(array[new.starts_at, case when tg_op = 'UPDATE' then old.starts_at end]) t
  where t is not null
  order by 1
  on conflict (day) do update set touched_at = clock_timestamp();
  return null;
end $$;
create trigger ping_availability_insert after insert on public.appointments
  for each row execute function private.ping_availability();
create function private.ping_shop() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.shop_pings default values on conflict (id) do update set touched_at = clock_timestamp();
  return null;
end $$;
do $$
declare t text;
begin
  foreach t in array array['shop_settings', 'business_hours', 'closures', 'services', 'barbers', 'barber_services', 'barber_hours', 'barber_time_off', 'promotions'] loop
    execute format('create trigger ping_shop after insert or update or delete on public.%I for each statement execute function private.ping_shop()', t);
  end loop;
end $$;
create trigger ping_availability_update after update of starts_at, ends_at, status, barber_id on public.appointments
  for each row execute function private.ping_availability();

-- ---------------------------------------------------------------- row-level security

alter table public.shop_settings enable row level security;
alter table public.business_hours enable row level security;
alter table public.closures enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.barber_services enable row level security;
alter table public.barber_hours enable row level security;
alter table public.barber_time_off enable row level security;
alter table public.profiles enable row level security;
alter table public.children enable row level security;
alter table public.push_tokens enable row level security;
alter table public.promotions enable row level security;
alter table public.appointments enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;
alter table public.availability_pings enable row level security;
alter table public.shop_pings enable row level security;

-- Start from nothing and grant only what the app uses. Bookings, payments and
-- roles have no write grant at all: they change only through the functions in
-- the next migration.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant select on public.shop_settings, public.business_hours, public.closures, public.services,
  public.barbers, public.barber_services, public.barber_hours, public.promotions,
  public.availability_pings, public.shop_pings to anon, authenticated;
grant select on public.barber_time_off, public.profiles, public.children, public.appointments,
  public.payments, public.notifications to authenticated;

grant update on public.shop_settings, public.business_hours to authenticated;
grant insert, delete on public.closures to authenticated;
grant insert, update on public.services to authenticated;
grant insert, delete on public.barber_time_off to authenticated;
grant insert, update, delete on public.promotions to authenticated;
grant insert (name, birth_year, notes), update (name, birth_year, notes), delete on public.children to authenticated;
grant update (full_name, phone, reminders_enabled, offers_enabled) on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "public read" on public.shop_settings for select using (true);
create policy "public read" on public.business_hours for select using (true);
create policy "public read" on public.closures for select using (true);
create policy "public read" on public.barber_services for select using (true);
create policy "public read" on public.barber_hours for select using (true);
create policy "public read" on public.availability_pings for select using (true);
create policy "public read" on public.shop_pings for select using (true);
create policy "active or admin" on public.services for select using (active or (select private.is_admin()));
create policy "active or staff" on public.barbers for select
  using (active or (select private.is_admin()) or id = (select private.my_barber_id()));
create policy "featured or admin" on public.promotions for select using (
  (select private.is_admin())
  or (active and featured and starts_on <= private.shop_today() and (ends_on is null or ends_on >= private.shop_today()))
);

create policy "admin updates" on public.shop_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin updates" on public.business_hours for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin inserts" on public.closures for insert to authenticated with check ((select private.is_admin()));
create policy "admin deletes" on public.closures for delete to authenticated using ((select private.is_admin()));
create policy "admin inserts" on public.services for insert to authenticated with check ((select private.is_admin()));
create policy "admin updates" on public.services for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin inserts" on public.promotions for insert to authenticated with check ((select private.is_admin()));
create policy "admin updates" on public.promotions for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin deletes" on public.promotions for delete to authenticated using ((select private.is_admin()));
create policy "staff read" on public.barber_time_off for select to authenticated using (private.manages_barber(barber_id));
create policy "admin inserts" on public.barber_time_off for insert to authenticated with check ((select private.is_admin()));
create policy "admin deletes" on public.barber_time_off for delete to authenticated using ((select private.is_admin()));

create policy "own, admin or serving barber" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()) or private.serves_customer(id));
create policy "own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own or staff read" on public.children for select to authenticated
  using (parent_id = (select auth.uid()) or (select private.is_admin()) or private.serves_customer(parent_id));
create policy "own insert" on public.children for insert to authenticated with check (parent_id = (select auth.uid()));
create policy "own update" on public.children for update to authenticated
  using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));
create policy "own delete" on public.children for delete to authenticated using (parent_id = (select auth.uid()));

create policy "own or staff" on public.appointments for select to authenticated
  using (customer_id = (select auth.uid()) or (select private.is_admin()) or barber_id = (select private.my_barber_id()));
create policy "via appointment" on public.payments for select to authenticated
  using (exists (select 1 from public.appointments a where a.id = appointment_id));

create policy "own" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "own update" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- live updates and photos

alter publication supabase_realtime add table public.appointments, public.notifications,
  public.availability_pings, public.shop_pings;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('barbers', 'barbers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "admin uploads barber photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'barbers' and (select private.is_admin()));
create policy "admin deletes barber photos" on storage.objects for delete to authenticated
  using (bucket_id = 'barbers' and (select private.is_admin()));
