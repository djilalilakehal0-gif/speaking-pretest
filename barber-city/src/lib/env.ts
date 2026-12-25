// Inlined by Metro at build time. The anon key is meant to be public: row-level
// security in the database decides what it can reach.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const isConfigured = SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';

/** One codebase, two apps: customers book in one, the shop runs on the other (`EXPO_PUBLIC_APP=shop`). */
export const isShopApp = process.env.EXPO_PUBLIC_APP === 'shop';
