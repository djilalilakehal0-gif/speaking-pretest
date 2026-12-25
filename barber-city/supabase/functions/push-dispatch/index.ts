// Delivers queued notifications through the Expo push service.
// Called every minute by pg_cron (private.dispatch_push) with a shared secret.
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPO_URL = Deno.env.get('EXPO_PUSH_URL') ?? 'https://exp.host/--/api/v2/push/send'; // overridden in tests
const EXPO_MAX = 100; // messages per request

type Batch = { notification_id: string; tokens: string[]; title: string; body: string; appointment_id: string | null };

Deno.serve(async (req) => {
  const secret = Deno.env.get('PUSH_FUNCTION_SECRET');
  if (!secret || req.headers.get('x-push-secret') !== secret) return new Response('Forbidden', { status: 403 });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await db.rpc('claim_push_batch', { p_limit: 500 });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const messages = (data as Batch[]).flatMap((n) =>
    n.tokens.map((to) => ({
      to, title: n.title, body: n.body, sound: 'default', channelId: 'bookings',
      data: { appointmentId: n.appointment_id },
    })),
  );

  const accessToken = Deno.env.get('EXPO_ACCESS_TOKEN'); // only if enhanced push security is on
  const dead: string[] = [];
  let sent = 0;
  for (let i = 0; i < messages.length; i += EXPO_MAX) {
    const chunk = messages.slice(i, i + EXPO_MAX);
    try {
      const res = await fetch(EXPO_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(chunk),
      });
      if (!res.ok) throw new Error(`Expo push ${res.status}: ${await res.text()}`);
      const { data: tickets } = await res.json();
      tickets.forEach((t: { status: string; details?: { error?: string } }, j: number) => {
        if (t.status === 'ok') sent++;
        else if (t.details?.error === 'DeviceNotRegistered') dead.push(chunk[j].to);
        else console.error('push rejected', t);
      });
    } catch (e) {
      console.error(e); // the in-app notification is still there; keep going with the next chunk
    }
  }
  if (dead.length) await db.rpc('drop_push_tokens', { p_tokens: dead });
  return Response.json({ sent, dropped: dead.length });
});
