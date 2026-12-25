import { execFileSync } from 'node:child_process';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Tests run against `supabase start`. The keys come from the CLI, nothing is hard-coded.
export const env = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }),
) as { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string; DB_URL: string };

if (!env.API_URL.includes('127.0.0.1')) throw new Error('Refusing to run tests against a remote project');

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const service = createClient(env.API_URL, env.SERVICE_ROLE_KEY, options);
export const guest = () => createClient(env.API_URL, env.ANON_KEY, options);

export function sql(query: string): string {
  return execFileSync('psql', [env.DB_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', query], { encoding: 'utf8' }).trim();
}

let n = 0;
export async function user(name: string): Promise<{ id: string; email: string; db: SupabaseClient }> {
  const email = `t${Date.now()}-${n++}@example.com`;
  const password = 'correct-horse-9';
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name, role: 'admin' } });
  if (created.error) throw created.error;
  const db = guest();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { id: created.data.user.id, email, db };
}

/** Unwraps a Supabase response, throwing its error. */
export async function ok<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}
export async function code(p: PromiseLike<{ error: { message: string } | null }>): Promise<string | undefined> {
  return (await p).error?.message;
}
