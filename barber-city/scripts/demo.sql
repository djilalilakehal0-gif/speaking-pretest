-- LOCAL DEVELOPMENT ONLY. Creates demo accounts and three months of history.
-- Run with: npm run db:demo   (never against a live project)
-- Sign in as admin@demo.test, barber@demo.test or customer@demo.test, password: barbercity
do $$
declare
  names text[] := array['Demo Admin','Marco Bellini','Karim Haddad','Luca Moretti','Yanis Benali','Tom Fischer','Omar Saleh','Hugo Martin','Pablo Ruiz','Elena Costa','Sami Nour','Nico Weber'];
  mails text[] := array['admin','barber','customer','luca','yanis','tom','omar','hugo','pablo','elena','sami','nico'];
  uid uuid; ids uuid[] := '{}'; i int; d date; b record; s record; t timestamptz; len interval; a uuid; owner uuid; kid record; st public.appointment_status; busy float;
begin
  if exists (select 1 from auth.users where email = 'admin@demo.test') then raise exception 'Demo data is already there. Run npm run db:reset first.'; end if;
  perform setseed(0.42);
  for i in 1..array_length(names, 1) loop
    uid := gen_random_uuid(); ids := ids || uid;
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mails[i] || '@demo.test', extensions.crypt('barbercity', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', names[i], 'phone', '+34 600 000 ' || lpad(i::text, 3, '0')), now() - (random() * 80 || ' days')::interval, now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, 'email', jsonb_build_object('sub', uid, 'email', mails[i] || '@demo.test'), now(), now(), now());
  end loop;
  update public.profiles p set created_at = u.created_at from auth.users u where u.id = p.id;
  update public.profiles set role = 'admin' where id = ids[1];
  update public.profiles set role = 'barber', barber_id = (select id from public.barbers where name = names[2]) where id = ids[2];
  insert into public.children (parent_id, name, birth_year, notes) values
    (ids[3], 'Adam', 2020, 'Doesn''t like the sound of clippers.'), (ids[3], 'Lina', 2017, null), (ids[10], 'Mateo', 2019, null);

  for d in select g::date from generate_series(current_date - 75, current_date + 6, interval '1 day') g where extract(dow from g) <> 0 loop
    for b in select * from public.barbers order by sort_order loop
      t := (d + '09:00'::time) at time zone 'Europe/Madrid';
      while t < (d + '18:30'::time) at time zone 'Europe/Madrid' loop
        select sv.* into s from public.services sv join public.barber_services bs on bs.service_id = sv.id and bs.barber_id = b.id order by random() limit 1;
        len := make_interval(mins => s.duration_minutes);
        if (t + len) > (d + '13:00'::time) at time zone 'Europe/Madrid' and t < (d + '14:00'::time) at time zone 'Europe/Madrid' then t := (d + '14:00'::time) at time zone 'Europe/Madrid'; continue; end if;
        busy := case when d > current_date + 1 then 0.25 else 0.42 + 0.0022 * (d - current_date + 75) + case when extract(dow from d) in (5, 6) then 0.2 else 0 end end;
        if random() < busy then
          owner := case when s.category = 'children' then (array[ids[3], ids[10]])[1 + floor(random() * 2)::int] else ids[4 + floor(random() * 9)::int] end;
          select * into kid from public.children where parent_id = owner and s.category = 'children' order by random() limit 1;
          st := case when t + len < now() then (case when random() < 0.05 then 'no_show' when random() < 0.06 then 'cancelled' else 'completed' end)::public.appointment_status else 'confirmed' end;
          insert into public.appointments (customer_id, child_id, child_name, barber_id, service_id, service_name, barber_name, category, starts_at, ends_at, status, price_cents, created_at)
          values (owner, kid.id, kid.name, b.id, s.id, s.name, b.name, s.category, t, t + len, st, s.price_cents, t - interval '3 days') returning id into a;
          if st = 'completed' and (t < now() - interval '1 day' or random() < 0.7) then
            insert into public.payments (appointment_id, amount_cents, method, recorded_by, paid_at)
            values (a, s.price_cents, (case when random() < 0.55 then 'card' when random() < 0.9 then 'cash' else 'transfer' end)::public.payment_method, ids[1], t + len);
            update public.appointments set paid_cents = s.price_cents where id = a;
          end if;
        end if;
        t := t + greatest(len, interval '30 minutes');
      end loop;
    end loop;
  end loop;
  delete from public.appointments where customer_id = ids[3] and status = 'confirmed';
end $$;
