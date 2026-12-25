import { expect, it } from 'vitest';

import { APP, MAIL, button, code, field, open, pickTime, problems, see, signIn } from './app';

it('takes a guest from a service to a booking, creating the account on the way', async () => {
  const address = `new${Date.now()}@example.com`;
  const p = await open('/services');
  await button(p, /^Signature Cut/).click();
  await button(p, /First barber free/).click();
  const time = await pickTime(p);
  await button(p, 'Continue').click();
  await button(p, /sign in/i).click();
  await button(p, 'Create an account').click();
  await button(p, 'Create account').click();
  await see(p, /Enter your/i); // validation before anything is sent
  await field(p, 'Full name').fill('Nadia Test');
  await field(p, 'Phone').fill('+34 600 111 222');
  await field(p, 'Email').fill(address);
  await field(p, 'Password').fill('first-password-1');
  await button(p, 'Create account').click();
  await field(p, '6-digit code').fill(await code(address));
  await button(p, 'Confirm booking').click();
  await see(p, 'You’re booked');
  await see(p, new RegExp(`at ${time}`));

  // Then the same person forgets the password.
  const q = await open('/forgot');
  await field(q, 'Email').fill(address);
  await fetch(`${MAIL}/messages`, { method: 'DELETE' });
  await button(q, 'Send code').click();
  await field(q, '6-digit code').fill(await code(address));
  await field(q, 'New password').fill('second-password-2');
  await button(q, 'Save new password').click();
  await see(q, /Password changed/);
  const r = await signIn(address, 'second-password-2');

  // And finally leaves.
  await r.goto(`${APP}/profile`);
  await button(r, 'Delete account').click();
  await button(r, /^Delete/).click();
  await see(r, 'Your account is deleted.');
});

it('gives a chair to only one of two people', async () => {
  const people = await Promise.all([signIn('hugo'), signIn('tom')]);
  for (const p of people) {
    await p.goto(`${APP}/services`);
    await button(p, /^Hot Towel Shave/).click();
    await button(p, /Marco Bellini/).click();
    await pickTime(p, 4);
    await button(p, 'Continue').click();
    await button(p, 'Confirm booking').waitFor();
  }
  await Promise.all(people.map((p) => button(p, 'Confirm booking').click()));
  const results = await Promise.all(people.map((p) => Promise.race([
    see(p, 'You’re booked').then(() => 'booked'), see(p, /That time was just taken/).then(() => 'refused'),
  ])));
  expect(results.sort()).toEqual(['booked', 'refused']);
});

it('keeps children under the parent’s account', async () => {
  const p = await signIn('customer');
  await p.goto(`${APP}/children`);
  await button(p, 'Add a child').click();
  await field(p, 'First name').fill('Sami');
  await button(p, /^Year of birth/).click();
  await button(p, '2019').click();
  await button(p, 'Add child').click();
  await button(p, /^Sami/).click();
  await button(p, 'Remove child').click();
  await button(p, /^Remove/).click();
  await button(p, /^Sami/).waitFor({ state: 'detached' });
});

it('threw no errors along the way', () => expect(problems).toEqual([]));
