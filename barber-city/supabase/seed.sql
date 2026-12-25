-- Starter catalogue. Edit everything later in the app (Manage > Services / Team / Offers).
insert into public.services (name, description, category, duration_minutes, price_cents, sort_order) values
  ('Coupe Signature', 'Conseil, coupe aux ciseaux ou à la tondeuse, shampooing et finitions.', 'men', 45, 2800, 1),
  ('Dégradé à blanc', 'Dégradé net à partir de zéro, fondu à la main et fini au rasoir.', 'men', 45, 3000, 2),
  ('Taille de barbe', 'Forme, contours et taille, avec serviette chaude et huile à barbe.', 'men', 30, 1800, 3),
  ('Rasage à l’ancienne', 'Rasage traditionnel au coupe-chou avec deux serviettes chaudes.', 'men', 40, 2600, 4),
  ('Coupe et barbe', 'La Coupe Signature et une taille de barbe complète en un seul rendez-vous.', 'men', 75, 4200, 5),
  ('Première coupe', 'Une première coupe tout en douceur, sur les genoux d’un parent. La première mèche est à vous.', 'children', 30, 1500, 1),
  ('Coupe Petit Gentleman', 'Une coupe rapide et calme, de 3 à 7 ans. Des pauses dès qu’il en faut.', 'children', 30, 1600, 2),
  ('Dégradé junior', 'Un dégradé léger, de 8 à 14 ans, validé avec un parent avant de commencer.', 'children', 40, 2000, 3);

insert into public.barbers (name, title, bio, sort_order) values
  ('Marco Bellini', 'Maître barbier', 'Rasage au coupe-chou et coupe italienne classique aux ciseaux.', 1),
  ('Adam Reyes', 'Spécialiste du dégradé', 'Dégradés à blanc, contours nets et coupes texturées.', 2),
  ('Sofia Lang', 'Enfants et coupes aux ciseaux', 'Patiente avec les premières fois et les petits qui bougent, à tout âge.', 3);

insert into public.barber_services (barber_id, service_id)
select b.id, s.id from public.barbers b cross join public.services s
where case b.name
  when 'Marco Bellini' then s.category = 'men'
  when 'Adam Reyes' then s.name not in ('Rasage à l’ancienne', 'Première coupe')
  else s.category = 'children' or s.name = 'Coupe Signature' end;

insert into public.barber_hours (barber_id, weekday, starts, ends)
select b.id, d, t.starts, t.ends
from public.barbers b cross join generate_series(1, 6) d
cross join (values ('09:00'::time, '13:00'::time), ('14:00'::time, '20:00'::time)) t(starts, ends);

insert into public.promotions (code, title, description, kind, value, category) values
  ('WELCOME10', '10 % sur votre prochain rendez-vous', 'Une fois par client, sur toutes les prestations.', 'percent', 10, null),
  ('KIDS5', 'Une remise pour les petits', 'Une utilisation par famille, tous les jours.', 'fixed', 500, 'children');
