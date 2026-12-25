import type { Category, PaymentMethod, Role, Status } from './types';

export const METHODS: Record<PaymentMethod, string> = { cash: 'Espèces', card: 'Carte', transfer: 'Virement' };
export const CATEGORIES: Record<Category, string> = { men: 'Hommes', children: 'Enfants' };
export const ROLES: Record<Role, string> = { customer: 'Client', barber: 'Barbier', admin: 'Gérant' };
export const STATUSES: Record<Status, string> = { confirmed: 'Confirmé', completed: 'Terminé', cancelled: 'Annulé', no_show: 'Absent' };
