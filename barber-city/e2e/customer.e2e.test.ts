import { expect, it } from 'vitest';

import { APP, MAIL, button, code, field, open, pickTime, problems, see, signIn } from './app';

it('takes a guest from a service to a booking, creating the account on the way', async () => {
  const address = `new${Date.now()}@example.com`;
  const p = await open('/services');
  await button(p, /^Coupe Signature/).click();
  await button(p, /Premier barbier libre/).click();
  const time = await pickTime(p);
  await button(p, 'Continuer').click();
  await button(p, /Se connecter/i).click();
  await button(p, 'Créer un compte').click();
  await button(p, 'Créer mon compte').click();
  await see(p, /Saisissez votre/i); // validation before anything is sent
  await field(p, 'Nom complet').fill('Nadia Test');
  await field(p, 'Téléphone').fill('+34 600 111 222');
  await field(p, 'E-mail').fill(address);
  await field(p, 'Mot de passe').fill('first-password-1');
  await button(p, 'Créer mon compte').click();
  await field(p, 'Code à 6 chiffres').fill(await code(address));
  await button(p, 'Confirmer le rendez-vous').click();
  await see(p, 'C’est réservé');
  await see(p, new RegExp(`à ${time}`));

  // Then the same person forgets the password.
  const q = await open('/forgot');
  await field(q, 'E-mail').fill(address);
  await fetch(`${MAIL}/messages`, { method: 'DELETE' });
  await button(q, 'Envoyer le code').click();
  await field(q, 'Code à 6 chiffres').fill(await code(address));
  await field(q, 'Nouveau mot de passe').fill('second-password-2');
  await button(q, 'Enregistrer le mot de passe').click();
  await see(q, /Mot de passe modifié/);
  const r = await signIn(address, 'second-password-2');

  // And finally leaves.
  await r.goto(`${APP}/profile`);
  await button(r, 'Supprimer le compte').click();
  await button(r, /^Supprimer/).click();
  await see(r, 'Votre compte est supprimé.');
});

it('gives a chair to only one of two people', async () => {
  const people = await Promise.all([signIn('hugo'), signIn('tom')]);
  for (const p of people) {
    await p.goto(`${APP}/services`);
    await button(p, /^Rasage à l’ancienne/).click();
    await button(p, /Marco Bellini/).click();
    await pickTime(p, 4);
    await button(p, 'Continuer').click();
    await button(p, 'Confirmer le rendez-vous').waitFor();
  }
  await Promise.all(people.map((p) => button(p, 'Confirmer le rendez-vous').click()));
  const results = await Promise.all(people.map((p) => Promise.race([
    see(p, 'C’est réservé').then(() => 'booked'), see(p, /Ce créneau vient d’être pris/).then(() => 'refused'),
  ])));
  expect(results.sort()).toEqual(['booked', 'refused']);
});

it('keeps children under the parent’s account', async () => {
  const p = await signIn('customer');
  await p.goto(`${APP}/children`);
  await button(p, 'Ajouter un enfant').click();
  await field(p, 'Prénom').fill('Sami');
  await button(p, /^Année de naissance/).click();
  await button(p, '2019').click();
  await button(p, 'Ajouter l’enfant').click();
  await button(p, /^Sami/).click();
  await button(p, 'Retirer l’enfant').click();
  await button(p, /^Retirer/).click();
  await button(p, /^Sami/).waitFor({ state: 'detached' });
});

it('threw no errors along the way', () => expect(problems).toEqual([]));
