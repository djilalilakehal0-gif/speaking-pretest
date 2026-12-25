import { expect, it } from 'vitest';

import { APP, SHOP, button, field, open, pickTime, problems, see, signIn } from './app';

it('moves and cancels a booking while the shop watches it live', async () => {
  const [p, desk] = await Promise.all([signIn('customer'), signIn('admin')]);
  await p.goto(`${APP}/services`);
  await button(p, /^Skin Fade/).click();
  await button(p, /First barber free/).click();
  await pickTime(p, 2);
  await button(p, 'Continue').click();
  await button(p, 'Confirm booking').click();
  await see(p, 'You’re booked');
  await see(desk, /New booking\. Karim Haddad: Skin Fade/);
  await button(p, 'View booking').click();
  await button(p, 'Change time or barber').click();
  const moved = await pickTime(p, 4);
  await button(p, 'Move booking').click();
  await see(p, /^Moved to/);
  await see(p, new RegExp(`^${moved} to`));
  await button(p, 'Cancel booking').click();
  await button(p, 'Cancel booking').click();
  await see(p, 'Booking cancelled.');
  await see(desk, /cancelled/i);
});

it('runs the desk: walk-in, payment, refund', async () => {
  const p = await signIn('admin');
  await p.goto(`${SHOP}/manage/new-booking`);
  await field(p, 'Customer’s name').fill('Walk In');
  await button(p, /^Service/).click();
  await button(p, /^Beard Sculpt/).click();
  await pickTime(p, 1);
  await button(p, /^Book /).click();
  await see(p, /^Booked for/);
  await button(p, /^Take payment/).click();
  await field(p, 'Amount in EUR').fill('999');
  await see(p, /Enter an amount up to/);
  await field(p, 'Amount in EUR').fill('18');
  await button(p, 'Card').click();
  await button(p, 'Record payment').click();
  await see(p, 'Payment recorded.');
  await button(p, 'Refund').click();
  await field(p, 'Amount in EUR').fill('5');
  await button(p, 'Record refund').click();
  await see(p, 'Refund recorded.');
  await button(p, 'Take payment, €5').waitFor();
});

it('manages the menu, the team, offers and settings', async () => {
  const [p, guest] = await Promise.all([signIn('admin'), open('/services')]);
  await button(guest, /^Beard Sculpt/).waitFor();
  await p.goto(`${SHOP}/manage/services`);
  await button(p, /^Beard Sculpt/).click();
  await field(p, 'Price in EUR').fill('19.50');
  await button(p, 'Save service').click();
  await see(p, 'Service saved.');
  await see(guest, '€19.50'); // without a refresh

  await p.goto(`${SHOP}/manage/team`);
  await button(p, /Adam Reyes/).click();
  const chooser = p.waitForEvent('filechooser');
  await button(p, 'Add a photo').click();
  await (await chooser).setFiles('assets/icon.png');
  await button(p, 'Change photo').waitFor();
  await button(p, 'Save barber').click();
  await see(p, 'Barber saved.');
  await guest.goto(`${APP}/home`);
  await guest.locator('img[src*="/storage/v1/object/public/barbers/"]').first().waitFor();

  await p.goto(`${SHOP}/manage/offers/new`);
  await field(p, 'Title').fill('Winter beard');
  await field(p, 'Code').fill('winter15');
  await field(p, 'Percent off').fill('150');
  await button(p, 'Save offer').click();
  await p.waitForTimeout(300);
  expect(p.url()).toContain('/offers/new'); // 150% is refused
  await field(p, 'Percent off').fill('15');
  await button(p, 'Save offer').click();
  await see(p, 'Offer saved.');
  await see(p, /WINTER15/);

  await p.goto(`${SHOP}/manage/settings`);
  await field(p, 'Address').fill('Calle Mayor 1, Madrid');
  await button(p, 'Save settings').click();
  await see(p, 'Settings saved.');
  await guest.goto(`${APP}/home`);
  await see(guest, 'Calle Mayor 1, Madrid');
});

it('shows a barber only their own chair', async () => {
  const p = await signIn('barber');
  await p.goto(`${SHOP}/manage/calendar`);
  await see(p, 'Calendar');
  expect(await p.getByRole('tab', { name: 'Reports' }).count()).toBe(0);
  for (const path of ['settings', 'payments', 'reports', 'customers', 'team']) {
    await p.goto(`${SHOP}/manage/${path}`);
    await p.waitForTimeout(700);
    expect(await p.getByText(/^(Shop settings|Payments|Revenue|Customers|Team)$/).filter({ visible: true }).count(), path).toBe(0);
  }
  const c = await signIn('customer');
  await c.goto(`${APP}/manage`);
  await c.waitForURL('**/home');
});

it('keeps the shop app shut until the owner gives access', async () => {
  const p = await signIn('nico', undefined, SHOP);
  await see(p, 'Waiting for access');
  await p.goto(`${SHOP}/manage/payments`);
  await see(p, 'Waiting for access');
  await p.goto(`${SHOP}/home`);
  await see(p, 'Waiting for access'); // the customer screens aren't in this app
  await button(p, 'Check again').click();
  await see(p, 'No access yet.');

  const boss = await signIn('admin');
  await boss.goto(`${SHOP}/manage/customers`);
  await button(boss, /^Nico Weber/).click();
  await button(boss, /^Customer, Books|^Customer/).click();
  await button(boss, /^(Admin|Owner)/).click();
  await button(boss, 'Save access').click();
  await see(boss, 'Access changed.');
  await button(p, 'Check again').click();
  await p.waitForURL('**/manage');
});

it('lets the owner book as a customer without mixing in the shop’s messages', async () => {
  const p = await signIn('admin', undefined, APP);
  await p.waitForURL('**/home');
  await p.goto(`${APP}/profile`);
  await see(p, 'Your children');
  expect(await p.getByText('Manage the shop').count()).toBe(0);
  await p.goto(`${APP}/notifications`);
  await see(p, 'All quiet');
});

it('threw no errors along the way', () => expect(problems).toEqual([]));
