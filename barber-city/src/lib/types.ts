import type { Database, Tables } from './database.types';

export type Appointment = Tables<'appointments'>;
export type AppNotification = Tables<'notifications'>;
export type Barber = Tables<'barbers'>;
export type BarberHours = Tables<'barber_hours'>;
export type BusinessHours = Tables<'business_hours'>;
export type Child = Tables<'children'>;
export type Closure = Tables<'closures'>;
export type Payment = Tables<'payments'>;
export type Profile = Tables<'profiles'>;
export type Promotion = Tables<'promotions'>;
export type Service = Tables<'services'>;
export type Shop = Tables<'shop_settings'>;
export type TimeOff = Tables<'barber_time_off'>;

export type Category = Database['public']['Enums']['service_category'];
export type PaymentMethod = Database['public']['Enums']['payment_method'];
export type Role = Database['public']['Enums']['user_role'];
export type Status = Database['public']['Enums']['appointment_status'];
export type Customer = Database['public']['Functions']['admin_customers']['Returns'][number];

export type Slot = { starts_at: string; barber_id: string };
export type Labelled = { label: string; revenue: number };
export type Dashboard = {
  today: number; today_before: number;
  week: number; week_before: number;
  month: number; month_before: number;
  customers: number; customers_new: number;
  appointments: number; appointments_upcoming: number;
  unpaid: number;
  daily: { day: string; revenue: number }[];
};
export type Report = {
  revenue: number; revenue_before: number; refunds: number; discounts: number;
  completed: number; confirmed: number; cancelled: number; no_show: number;
  average_ticket: number; new_customers: number;
  daily: { day: string; revenue: number; appointments: number }[];
  by_barber: Labelled[]; by_service: Labelled[]; by_method: Labelled[]; by_category: Labelled[];
};
