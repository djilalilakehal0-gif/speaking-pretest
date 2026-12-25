import { z } from 'zod';

const PHONE = /^\+?[0-9 ().-]{6,24}$/;
export const email = z.string().trim().toLowerCase().pipe(z.email('Saisissez une adresse e-mail valide.'));
export const password = z.string().min(8, '8 caractères minimum.').max(72, '72 caractères maximum.');
export const fullName = z.string().trim().min(2, 'Saisissez votre nom.').max(80, '80 caractères maximum.');
export const phone = z.string().trim().regex(PHONE, 'Saisissez un numéro, par exemple +33 6 00 00 00 00.');
export const optionalPhone = z.string().trim().refine((v) => v === '' || PHONE.test(v), 'Saisissez un numéro ou laissez vide.');
