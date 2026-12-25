import { z } from 'zod';

const PHONE = /^\+?[0-9 ().-]{6,24}$/;
export const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.'));
export const password = z.string().min(8, 'Use at least 8 characters.').max(72, 'Use 72 characters or fewer.');
export const fullName = z.string().trim().min(2, 'Enter your name.').max(80, 'Use 80 characters or fewer.');
export const phone = z.string().trim().regex(PHONE, 'Enter a phone number, such as +34 600 000 000.');
export const optionalPhone = z.string().trim().refine((v) => v === '' || PHONE.test(v), 'Enter a phone number, or leave this empty.');
