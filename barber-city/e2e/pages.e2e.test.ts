// The two apps as GitHub Pages serves them to iPhones: in folders, with one 404 page for the whole site.
import type { Server } from 'node:http';

import { chromium, devices, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { button, field, see } from './app';
import { servePages } from './serve.mjs';

const SITE = 'http://localhost:4600/speaking-pretest';
let browser: Browser;
let server: Server;
const problems: string[] = [];
beforeAll(async () => { server = await servePages(4600, 'dist-pages', '/speaking-pretest'); browser = await chromium.launch(); });
afterAll(async () => { await browser.close(); server.close(); });

async function iphone(installed = false): Promise<Page> {
  const context = await browser.newContext({ ...devices['iPhone 15'], reducedMotion: 'reduce' });
  if (installed) await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => { if (r.status() === 404 && r.request().resourceType() !== 'document') problems.push(`404 ${r.url()}`); });
  return page;
}

it.each([['barber-city', 'Barber City'], ['barber-city-manager', 'Barber City Manager']])('%s explains how to install itself, once', async (folder, name) => {
  const p = await iphone();
  await p.goto(`${SITE}/${folder}/`);
  await see(p, `Installer ${name}`);
  await button(p, 'J’ai compris').click();
  await p.reload();
  await p.waitForTimeout(4000);
  expect(await p.getByText(`Installer ${name}`).filter({ visible: true }).count()).toBe(0);

  const manifest = await (await p.request.get(`${SITE}/${folder}/manifest.webmanifest`)).json() as { name: string; start_url: string };
  expect(manifest).toMatchObject({ name, start_url: `/speaking-pretest/${folder}/` });
  expect((await p.request.get(`${SITE}/${folder}/icon.png`)).ok()).toBe(true);
});

it('says nothing about installing once it is installed', async () => {
  const p = await iphone(true);
  await p.goto(`${SITE}/barber-city/`);
  await p.waitForURL('**/barber-city/onboarding');
  await p.waitForTimeout(3000);
  expect(await p.getByText('Installer Barber City').count()).toBe(0);
});

it('opens an inner address through the 404 page, and keeps the two apps’ sessions apart', async () => {
  const p = await iphone(true);
  await p.goto(`${SITE}/barber-city/services`);
  await see(p, 'Coupe Signature');
  expect(new URL(p.url()).pathname).toBe('/speaking-pretest/barber-city/services');

  await p.goto(`${SITE}/barber-city-manager/`);
  await field(p, 'E-mail').fill('admin@demo.test');
  await field(p, 'Mot de passe').fill('barbercity');
  await button(p, 'Se connecter').click();
  await p.waitForURL('**/barber-city-manager/manage');
  await p.goto(`${SITE}/barber-city/profile`);
  await button(p, /Se connecter/i).waitFor();
});

it('threw no errors along the way', () => expect(problems).toEqual([]));
