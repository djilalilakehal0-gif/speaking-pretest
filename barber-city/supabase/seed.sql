-- Starter catalogue. Edit everything later in the app (Manage > Services / Team / Offers).
insert into public.services (name, description, category, duration_minutes, price_cents, sort_order) values
  ('Signature Cut', 'Consultation, scissor or clipper cut, wash and finish.', 'men', 45, 2800, 1),
  ('Skin Fade', 'Clean fade from zero, blended by hand and finished with a razor.', 'men', 45, 3000, 2),
  ('Beard Sculpt', 'Shape, line and trim with hot towel and beard oil.', 'men', 30, 1800, 3),
  ('Hot Towel Shave', 'Traditional straight-razor shave with two hot towels.', 'men', 40, 2600, 4),
  ('Cut and Beard', 'The Signature Cut and a full Beard Sculpt in one visit.', 'men', 75, 4200, 5),
  ('First Haircut', 'A slow, gentle first cut. Sit on a parent''s lap and take a lock home.', 'children', 30, 1500, 1),
  ('Little Gent Cut', 'A quick, quiet cut for ages 3 to 7. Breaks whenever they need one.', 'children', 30, 1600, 2),
  ('Junior Fade', 'A soft fade for ages 8 to 14, checked with a parent before we start.', 'children', 40, 2000, 3);

insert into public.barbers (name, title, bio, sort_order) values
  ('Marco Bellini', 'Master barber', 'Straight-razor shaves and classic Italian scissor work.', 1),
  ('Adam Reyes', 'Fade specialist', 'Skin fades, sharp lines and textured crops.', 2),
  ('Sofia Lang', 'Children and scissor cuts', 'Patient with first-timers and wigglers of every age.', 3);

insert into public.barber_services (barber_id, service_id)
select b.id, s.id from public.barbers b cross join public.services s
where case b.name
  when 'Marco Bellini' then s.category = 'men'
  when 'Adam Reyes' then s.name not in ('Hot Towel Shave', 'First Haircut')
  else s.category = 'children' or s.name = 'Signature Cut' end;

insert into public.barber_hours (barber_id, weekday, starts, ends)
select b.id, d, t.starts, t.ends
from public.barbers b cross join generate_series(1, 6) d
cross join (values ('09:00'::time, '13:00'::time), ('14:00'::time, '20:00'::time)) t(starts, ends);

insert into public.promotions (code, title, description, kind, value, category) values
  ('WELCOME10', '10% off your next booking', 'Once per customer, on any service.', 'percent', 10, null),
  ('KIDS5', 'A little off for little ones', 'One use per family, any day of the week.', 'fixed', 500, 'children');
