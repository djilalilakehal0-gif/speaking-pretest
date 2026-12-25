import { expect, it } from 'vitest';

import { APP, SHOP, button, field, open, pickTime, problems, see, signIn } from './app';

it('moves and cancels a booking while the shop watches it live', async () => {
  const [p, desk] = await Promise.all([signIn('customer'), signIn('admin')]);
  await p.goto(`${APP}/services`);
  await button(p, /^Dégradé à blanc/).click();
  await button(p, /Premier barbier libre/).click();
  await pickTime(p, 2);
  await button(p, 'Continuer').click();
  await button(p, 'Confirmer le rendez-vous').click();
  await see(p, 'C’est réservé');
  await see(desk, /Nouveau rendez-vous\. Karim Haddad\s: Dégradé à blanc/);
  await button(p, 'Voir le rendez-vous').click();
  await button(p, 'Changer l’heure ou le barbier').click();
  const moved = await pickTime(p, 4);
  await button(p, 'Déplacer le rendez-vous').click();
  await see(p, /^Rendez-vous déplacé/);
  await see(p, new RegExp(`^${moved} à`));
  await button(p, 'Annuler le rendez-vous').click();
  await button(p, 'Annuler le rendez-vous').click();
  await see(p, 'Rendez-vous annulé.');
  await see(desk, /annulé/i);
});

it('runs the desk: walk-in, payment, refund', async () => {
  const p = await signIn('admin');
  await p.goto(`${SHOP}/manage/new-booking`);
  await field(p, 'Nom du client').fill('Walk In');
  await button(p, /^Prestation/).click();
  await button(p, /^Taille de barbe/).click();
  await pickTime(p, 1);
  await button(p, /^Réserver /).click();
  await see(p, /^Rendez-vous réservé/);
  await button(p, /^Encaisser/).click();
  await field(p, 'Montant en EUR').fill('999');
  await see(p, /Saisissez un montant de/);
  await field(p, 'Montant en EUR').fill('18');
  await button(p, 'Carte').click();
  await button(p, 'Enregistrer le paiement').click();
  await see(p, 'Paiement enregistré.');
  await button(p, 'Rembourser').click();
  await field(p, 'Montant en EUR').fill('5');
  await button(p, 'Enregistrer le remboursement').click();
  await see(p, 'Remboursement enregistré.');
  await button(p, 'Encaisser 5 €').waitFor();
});

it('manages the menu, the team, offers and settings', async () => {
  const [p, guest] = await Promise.all([signIn('admin'), open('/services')]);
  await button(guest, /^Taille de barbe/).waitFor();
  await p.goto(`${SHOP}/manage/services`);
  await button(p, /^Taille de barbe/).click();
  await field(p, 'Prix en EUR').fill('19,50');
  await button(p, 'Enregistrer la prestation').click();
  await see(p, 'Prestation enregistrée.');
  await see(guest, '19,50 €'); // without a refresh

  await p.goto(`${SHOP}/manage/team`);
  await button(p, /Adam Reyes/).click();
  const chooser = p.waitForEvent('filechooser');
  await button(p, 'Ajouter une photo').click();
  await (await chooser).setFiles('assets/icon.png');
  await button(p, 'Changer la photo').waitFor();
  await button(p, 'Enregistrer le barbier').click();
  await see(p, 'Barbier enregistré.');
  await guest.goto(`${APP}/home`);
  await guest.locator('img[src*="/storage/v1/object/public/barbers/"]').first().waitFor();

  await p.goto(`${SHOP}/manage/offers/new`);
  await field(p, 'Titre').fill('Winter beard');
  await field(p, 'Code').fill('winter15');
  await field(p, 'Réduction en %').fill('150');
  await button(p, 'Enregistrer l’offre').click();
  await p.waitForTimeout(300);
  expect(p.url()).toContain('/offers/new'); // 150% is refused
  await field(p, 'Réduction en %').fill('15');
  await button(p, 'Enregistrer l’offre').click();
  await see(p, 'Offre enregistrée.');
  await see(p, /WINTER15/);

  await p.goto(`${SHOP}/manage/settings`);
  await field(p, 'Adresse').fill('Calle Mayor 1, Madrid');
  await button(p, 'Enregistrer les réglages').click();
  await see(p, 'Réglages enregistrés.');
  await guest.goto(`${APP}/home`);
  await see(guest, 'Calle Mayor 1, Madrid');
});

it('shows a barber only their own chair', async () => {
  const p = await signIn('barber');
  await p.goto(`${SHOP}/manage/calendar`);
  await see(p, 'Agenda');
  expect(await p.getByRole('tab', { name: 'Rapports' }).count()).toBe(0);
  for (const path of ['settings', 'payments', 'reports', 'customers', 'team']) {
    await p.goto(`${SHOP}/manage/${path}`);
    await p.waitForTimeout(700);
    expect(await p.getByText(/^(Réglages du salon|Paiements|Chiffre d’affaires|Clients|Équipe)$/).filter({ visible: true }).count(), path).toBe(0);
  }
  const c = await signIn('customer');
  await c.goto(`${APP}/manage`);
  await c.waitForURL('**/home');
});

it('keeps the shop app shut until the owner gives access', async () => {
  const p = await signIn('nico', undefined, SHOP);
  await see(p, 'En attente d’accès');
  await p.goto(`${SHOP}/manage/payments`);
  await see(p, 'En attente d’accès');
  await p.goto(`${SHOP}/home`);
  await see(p, 'En attente d’accès'); // the customer screens aren't in this app
  await button(p, 'Vérifier à nouveau').click();
  await see(p, 'Pas encore d’accès.');

  const boss = await signIn('admin');
  await boss.goto(`${SHOP}/manage/customers`);
  await button(boss, /^Nico Weber/).click();
  await button(boss, /^Client/).click();
  await button(boss, /^Gérant/).click();
  await button(boss, 'Enregistrer l’accès').click();
  await see(boss, 'Accès modifié.');
  await button(p, 'Vérifier à nouveau').click();
  await p.waitForURL('**/manage');
});

it('lets the owner book as a customer without mixing in the shop’s messages', async () => {
  const p = await signIn('admin', undefined, APP);
  await p.waitForURL('**/home');
  await p.goto(`${APP}/profile`);
  await see(p, 'Vos enfants');
  expect(await p.getByText('Gérer le salon').count()).toBe(0);
  await p.goto(`${APP}/notifications`);
  await see(p, 'Tout est calme');
});

it('threw no errors along the way', () => expect(problems).toEqual([]));
