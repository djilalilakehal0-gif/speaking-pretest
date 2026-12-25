-- The app speaks French. Same functions as before, with the messages they write in French.

create or replace function private.when_text(p_at timestamptz) returns text
language sql stable set search_path = '' as $$
  select format('%s %s %s à %s',
    (array['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'])[extract(dow from t)::integer + 1],
    case extract(day from t) when 1 then '1er' else extract(day from t)::text end,
    (array['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'])[extract(month from t)::integer],
    to_char(t, 'HH24:MI'))
  from (select p_at at time zone private.tz() as t) x
$$;

create or replace function public.book_appointment(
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
  perform private.notify(v_me.id, 'booked', 'Rendez-vous confirmé',
    format('%s avec %s, %s.', v_row.service_name, v_row.barber_name, private.when_text(v_row.starts_at)), v_row.id);
  perform private.notify_staff(v_row.barber_id, 'booked', 'Nouveau rendez-vous',
    format('%s : %s avec %s, %s.', coalesce(nullif(v_me.full_name, ''), 'Un client'), v_row.service_name, v_row.barber_name,
      private.when_text(v_row.starts_at)), v_row.id);
  return v_row;
end $$;

create or replace function public.staff_book(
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
  perform private.notify(p_customer, 'booked', 'Rendez-vous confirmé',
    format('%s avec %s, %s.', v_row.service_name, v_row.barber_name, private.when_text(v_row.starts_at)), v_row.id);
  perform private.notify_staff(v_row.barber_id, 'booked', 'Nouveau rendez-vous',
    format('%s : %s avec %s, %s.', coalesce(v_row.guest_name, 'Un client'), v_row.service_name, v_row.barber_name,
      private.when_text(v_row.starts_at)), v_row.id);
  return v_row;
end $$;

create or replace function public.reschedule_appointment(p_appointment uuid, p_starts_at timestamptz, p_barber uuid default null)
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
  perform private.notify(v_row.customer_id, 'rescheduled', 'Rendez-vous déplacé',
    format('%s avec %s : désormais %s.', v_row.service_name, v_row.barber_name, private.when_text(v_row.starts_at)), v_row.id);
  perform private.notify_staff(v_row.barber_id, 'rescheduled', 'Rendez-vous déplacé',
    format('%s avec %s : %s, au lieu de %s.', v_row.service_name, v_row.barber_name,
      private.when_text(v_row.starts_at), private.when_text(v_old.starts_at)), v_row.id);
  if v_old.barber_id <> v_row.barber_id then
    perform private.notify(p.id, 'cancelled', 'Rendez-vous confié à un collègue',
      format('%s, %s : désormais avec %s.', v_row.service_name, private.when_text(v_old.starts_at), v_row.barber_name), null)
    from public.profiles p where p.role = 'barber' and p.barber_id = v_old.barber_id;
  end if;
  return v_row;
end $$;

create or replace function public.cancel_appointment(p_appointment uuid, p_reason text default null)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare v public.appointments;
begin
  v := private.lock_changeable(p_appointment);
  if v.paid_cents > 0 then raise exception 'refund_first'; end if;
  update public.appointments set status = 'cancelled', cancelled_at = now(), cancel_reason = nullif(trim(p_reason), '')
  where id = v.id returning * into v;
  perform private.notify(v.customer_id, 'cancelled', 'Rendez-vous annulé',
    format('%s avec %s, %s : annulé.', v.service_name, v.barber_name, private.when_text(v.starts_at)), v.id);
  perform private.notify_staff(v.barber_id, 'cancelled', 'Rendez-vous annulé',
    format('%s avec %s, %s. Le créneau est de nouveau libre.', v.service_name, v.barber_name, private.when_text(v.starts_at)), v.id);
  return v;
end $$;

create or replace function public.delete_my_account() returns void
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
    update public.appointments set status = 'cancelled', cancelled_at = now(), cancel_reason = 'Compte supprimé' where id = v.id;
    perform private.notify_staff(v.barber_id, 'cancelled', 'Rendez-vous annulé',
      format('%s avec %s, %s. Le créneau est de nouveau libre.', v.service_name, v.barber_name, private.when_text(v.starts_at)), v.id);
  end loop;
  update public.appointments set guest_name = 'Client supprimé', guest_phone = null, child_name = null, note = null
  where customer_id = v_me;
  delete from auth.users where id = v_me;
end $$;

create or replace function public.announce_promotion(p_promotion uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare v public.promotions; n integer;
begin
  perform private.require_admin();
  select * into v from public.promotions where id = p_promotion and active;
  if not found then raise exception 'not_found'; end if;
  insert into public.notifications (user_id, kind, title, body)
  select id, 'offer', v.title, trim(v.description || ' Code : ' || v.code || '.')
  from public.profiles where role = 'customer' and offers_enabled;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function private.send_reminders() returns void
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
  select customer_id, 'reminder', 'Votre rendez-vous approche',
    format('%s avec %s, %s.', service_name, barber_name, private.when_text(starts_at)), id
  from due
$$;

-- The starter catalogue, where the shop has not reworded it.
update public.services s set name = v.fr from (values
  ('Signature Cut', 'Coupe Signature'),
  ('Skin Fade', 'Dégradé à blanc'),
  ('Beard Sculpt', 'Taille de barbe'),
  ('Hot Towel Shave', 'Rasage à l’ancienne'),
  ('Cut and Beard', 'Coupe et barbe'),
  ('First Haircut', 'Première coupe'),
  ('Little Gent Cut', 'Coupe Petit Gentleman'),
  ('Junior Fade', 'Dégradé junior')
) v(en, fr) where s.name = v.en;
update public.services s set description = v.fr from (values
  ('Consultation, scissor or clipper cut, wash and finish.', 'Conseil, coupe aux ciseaux ou à la tondeuse, shampooing et finitions.'),
  ('Clean fade from zero, blended by hand and finished with a razor.', 'Dégradé net à partir de zéro, fondu à la main et fini au rasoir.'),
  ('Shape, line and trim with hot towel and beard oil.', 'Forme, contours et taille, avec serviette chaude et huile à barbe.'),
  ('Traditional straight-razor shave with two hot towels.', 'Rasage traditionnel au coupe-chou avec deux serviettes chaudes.'),
  ('The Signature Cut and a full Beard Sculpt in one visit.', 'La Coupe Signature et une taille de barbe complète en un seul rendez-vous.'),
  ('A slow, gentle first cut. Sit on a parent''s lap and take a lock home.', 'Une première coupe tout en douceur, sur les genoux d’un parent. La première mèche est à vous.'),
  ('A quick, quiet cut for ages 3 to 7. Breaks whenever they need one.', 'Une coupe rapide et calme, de 3 à 7 ans. Des pauses dès qu’il en faut.'),
  ('A soft fade for ages 8 to 14, checked with a parent before we start.', 'Un dégradé léger, de 8 à 14 ans, validé avec un parent avant de commencer.')
) v(en, fr) where s.description = v.en;
update public.barbers b set title = v.fr from (values
  ('Master barber', 'Maître barbier'),
  ('Fade specialist', 'Spécialiste du dégradé'),
  ('Children and scissor cuts', 'Enfants et coupes aux ciseaux')
) v(en, fr) where b.title = v.en;
update public.barbers b set bio = v.fr from (values
  ('Straight-razor shaves and classic Italian scissor work.', 'Rasage au coupe-chou et coupe italienne classique aux ciseaux.'),
  ('Skin fades, sharp lines and textured crops.', 'Dégradés à blanc, contours nets et coupes texturées.'),
  ('Patient with first-timers and wigglers of every age.', 'Patiente avec les premières fois et les petits qui bougent, à tout âge.')
) v(en, fr) where b.bio = v.en;
update public.promotions p set title = v.fr from (values
  ('10% off your next booking', '10 % sur votre prochain rendez-vous'),
  ('A little off for little ones', 'Une remise pour les petits')
) v(en, fr) where p.title = v.en;
update public.promotions p set description = v.fr from (values
  ('Once per customer, on any service.', 'Une fois par client, sur toutes les prestations.'),
  ('One use per family, any day of the week.', 'Une utilisation par famille, tous les jours.')
) v(en, fr) where p.description = v.en;
