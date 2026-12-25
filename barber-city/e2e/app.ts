// Drives both apps, built for the web, against the local Supabase with the demo data loaded:
//   npm run db:reset && npm run db:demo && npm run build:web && npm run build:web:shop && npm run build:pages && npm run test:e2e
import type { Server } from 'node:http';

import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll } from 'vitest';

import { serve } from './serve.mjs';

// Test files run side by side, each with its own server and browser.
const PORT = 4310 + Number(process.env.VITEST_POOL_ID ?? 1);
export const APP = `http://localhost:${PORT}`; // the customer app
export const SHOP = `http://localhost:${PORT + 100}`; // the shop app
export const MAIL = 'http://127.0.0.1:54324/api/v1';
let browser: Browser;
let servers: Server[] = [];
export const problems: string[] = [];

beforeAll(async () => { servers = await Promise.all([serve(PORT, 'dist'), serve(PORT + 100, 'dist-shop')]); browser = await chromium.launch(); });
afterAll(async () => { await browser.close(); servers.forEach((s) => s.close()); });

export async function open(path = '/', app = APP, viewport = { width: 390, height: 844 }): Promise<Page> {
  const context = await browser.newContext({ viewport, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) problems.push(m.text()); });
  await page.goto(app + path);
  return page;
}
// A stack keeps earlier screens mounted, so only what is on screen counts.
export const button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true }).last();
export const field = (p: Page, label: string) => p.getByLabel(label, { exact: true }).filter({ visible: true }).last();
export const see = (p: Page, text: string | RegExp) => p.getByText(text).filter({ visible: true }).first().waitFor();

export async function signIn(who: string, password = 'barbercity', app = who === 'admin' || who === 'barber' ? SHOP : APP) {
  const p = await open('/sign-in', app);
  await field(p, 'E-mail').fill(who.includes('@') ? who : `${who}@demo.test`);
  await field(p, 'Mot de passe').fill(password);
  await button(p, 'Se connecter').click();
  await p.waitForURL(/\/(home|manage|no-access)/);
  return p;
}
export async function pickTime(p: Page, day = 3) {
  await p.getByRole('button', { name: /, \d+ créneaux? libres?/ }).nth(day).click();
  const slot = p.getByRole('button', { name: /^\d\d:\d\d$/ }).filter({ visible: true }).first();
  await slot.click();
  return (await slot.innerText()).trim();
}
export async function code(address: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const { messages } = await (await fetch(`${MAIL}/search?query=${encodeURIComponent(`to:${address}`)}`)).json() as { messages: { ID: string }[] };
    if (messages.length) {
      const mail = await (await fetch(`${MAIL}/message/${messages[0].ID}`)).json() as { Text: string };
      const found = mail.Text.match(/\b\d{6}\b/);
      if (found) return found[0];
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`No code arrived for ${address}`);
}
