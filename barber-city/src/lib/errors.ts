// Database functions raise short codes; this is where they become sentences.
const MESSAGES: Record<string, string> = {
  slot_taken: 'Ce créneau vient d’être pris. Choisissez-en un autre.',
  too_late: 'Le rendez-vous est trop proche pour être modifié ici. Appelez le salon et nous trouverons une solution.',
  not_changeable: 'Ce rendez-vous est déjà clôturé et ne peut plus être modifié.',
  not_started: 'Possible une fois le rendez-vous commencé.',
  refund_first: 'Ce rendez-vous a été payé. Il faut le rembourser avant de l’annuler.',
  too_many_bookings: 'Vous avez atteint la limite de rendez-vous à venir. Annulez-en un ou attendez votre prochaine visite.',
  service_unavailable: 'Cette prestation n’est pas proposée en ce moment.',
  child_required: 'Choisissez l’enfant concerné par cette coupe.',
  child_not_found: 'Cet enfant ne figure plus dans votre liste.',
  child_wrong_service: 'Cette prestation est pour adultes. Choisissez-en une dans la carte enfants.',
  promo_invalid: 'Ce code n’est pas reconnu.',
  promo_expired: 'Cette offre est terminée.',
  promo_wrong_service: 'Ce code ne s’applique pas à cette prestation.',
  promo_used_up: 'Cette offre est épuisée.',
  promo_already_used: 'Vous avez déjà utilisé ce code.',
  amount_invalid: 'Le montant doit être supérieur à zéro et ne pas dépasser ce qui est dû.',
  name_required: 'Saisissez le nom du client.',
  hours_invalid: 'Deux plages se chevauchent, ou l’une finit avant de commencer.',
  barber_required: 'Choisissez le barbier associé à ce compte.',
  barber_linked: 'Un autre compte est déjà associé à ce barbier.',
  last_admin: 'Le salon a besoin d’au moins un gérant. Nommez d’abord quelqu’un d’autre.',
  not_allowed: 'Votre compte n’y a pas accès.',
  not_found: 'Élément introuvable. Il a peut-être été modifié sur un autre appareil.',
  not_signed_in: 'Connectez-vous pour continuer.',
  range_invalid: 'Choisissez une période de 400 jours maximum.',
  invalid_timezone: 'Ce fuseau horaire n’est pas reconnu. Utilisez un nom comme Europe/Paris.',
  'Invalid login credentials': 'E-mail ou mot de passe incorrect.',
  'User already registered': 'Un compte existe déjà avec cet e-mail. Connectez-vous.',
  'Token has expired or is invalid': 'Ce code est incorrect ou a expiré. Demandez-en un nouveau.',
  'New password should be different from the old password.': 'Choisissez un mot de passe que vous n’avez pas encore utilisé ici.',
  'Email not confirmed': 'Confirmez d’abord votre e-mail. Nous pouvons vous envoyer un nouveau code.',
};

export function errorText(error: unknown): string {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : String(error);
  if (MESSAGES[message]) return MESSAGES[message];
  if (/network request failed|failed to fetch|fetch failed/i.test(message)) return 'Pas de connexion. Vérifiez votre accès à Internet et réessayez.';
  if (/rate limit|security purposes/i.test(message)) return 'Trop de tentatives. Patientez une minute et réessayez.';
  if (/promotions_code_key/.test(message)) return 'Une autre offre utilise déjà ce code.';
  return 'Cela n’a pas fonctionné. Réessayez dans un instant.';
}
