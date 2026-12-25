// Database functions raise short codes; this is where they become sentences.
const MESSAGES: Record<string, string> = {
  slot_taken: 'That time was just taken. Pick another one.',
  too_late: 'It’s too close to the appointment to change it here. Call the shop and we’ll sort it out.',
  not_changeable: 'This booking is already closed, so it can’t be changed.',
  not_started: 'You can do this once the appointment has started.',
  refund_first: 'This booking has a payment on it. It needs a refund before it can be cancelled.',
  too_many_bookings: 'You’ve reached the limit of open bookings. Cancel one or wait until your next visit.',
  service_unavailable: 'This service isn’t offered at the moment.',
  child_required: 'Choose which child this haircut is for.',
  child_not_found: 'That child is no longer in your family list.',
  child_wrong_service: 'This service is for adults. Pick one from the children’s menu.',
  promo_invalid: 'We don’t recognise that code.',
  promo_expired: 'That offer has ended.',
  promo_wrong_service: 'That code doesn’t apply to this service.',
  promo_used_up: 'That offer has been fully claimed.',
  promo_already_used: 'You’ve already used this code.',
  amount_invalid: 'The amount must be above zero and no more than what is owed.',
  name_required: 'Enter the customer’s name.',
  hours_invalid: 'Two shifts overlap, or one ends before it starts.',
  barber_required: 'Choose which barber this account belongs to.',
  barber_linked: 'Another account is already linked to that barber.',
  last_admin: 'The shop needs at least one admin. Make someone else an admin first.',
  not_allowed: 'Your account doesn’t have access to this.',
  not_found: 'We couldn’t find that. It may have been changed on another device.',
  not_signed_in: 'Sign in to continue.',
  range_invalid: 'Choose a period of up to 400 days.',
  invalid_timezone: 'That time zone isn’t recognised. Use a name such as Europe/Madrid.',
  'Invalid login credentials': 'That email and password don’t match.',
  'User already registered': 'There’s already an account with this email. Sign in instead.',
  'Token has expired or is invalid': 'That code is wrong or has expired. Request a new one.',
  'New password should be different from the old password.': 'Choose a password you haven’t used here before.',
  'Email not confirmed': 'Confirm your email first. We can send you a new code.',
};

export function errorText(error: unknown): string {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : String(error);
  if (MESSAGES[message]) return MESSAGES[message];
  if (/network request failed|failed to fetch|fetch failed/i.test(message)) return 'No connection. Check your internet and try again.';
  if (/rate limit|security purposes/i.test(message)) return 'Too many attempts. Wait a minute and try again.';
  if (/promotions_code_key/.test(message)) return 'Another offer already uses that code.';
  return 'That didn’t work. Try again in a moment.';
}
