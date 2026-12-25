import type { Category, PaymentMethod, Role } from './types';

export const METHODS: Record<PaymentMethod, string> = { cash: 'Cash', card: 'Card', transfer: 'Bank transfer' };
export const CATEGORIES: Record<Category, string> = { men: 'Men', children: 'Children' };
export const ROLES: Record<Role, string> = { customer: 'Customer', barber: 'Barber', admin: 'Admin' };
