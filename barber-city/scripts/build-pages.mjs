// Builds both apps for GitHub Pages, ready to be added to an iPhone home screen:
//   npm run build:pages -- <site folder>
// Writes <site>/barber-city, <site>/barber-city-manager and <site>/404.html.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = '/speaking-pretest'; // the repository's address on github.io
const APPS = [
  { variant: 'customer', folder: 'barber-city', name: 'Barber City', short: 'Barber City', icon: 'web-icon.png', color: '#080808' },
  { variant: 'shop', folder: 'barber-city-manager', name: 'Barber City Manager', short: 'BC Manager', icon: 'web-icon-shop.png', color: '#5C1622' },
];
const root = fileURLToPath(new URL('..', import.meta.url));
const site = resolve(process.argv[2] ?? 'dist-pages');
mkdirSync(site, { recursive: true });

for (const app of APPS) {
  const base = `${SITE}/${app.folder}`;
  const out = join(site, app.folder);
  execFileSync('npx', ['expo', 'export', '--platform', 'web', '--clear', '--output-dir', out], {
    cwd: root, stdio: 'inherit', env: { ...process.env, EXPO_PUBLIC_APP: app.variant, WEB_BASE_URL: base },
  });
  copyFileSync(join(root, 'assets', app.icon), join(out, 'icon.png'));
  writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
    name: app.name, short_name: app.short, lang: 'fr', id: `${base}/`, start_url: `${base}/`, scope: `${base}/`, display: 'standalone',
    background_color: '#080808', theme_color: '#080808', icons: [{ src: 'icon.png', sizes: '512x512', type: 'image/png' }],
  }));
  const page = join(out, 'index.html');
  const html = readFileSync(page, 'utf8');
  const next = html
    .replace('<html lang="en">', '<html lang="fr">')
    .replace(/(<meta name="viewport" content="[^"]*)"/, '$1, viewport-fit=cover"')
    // 404.html puts the address someone asked for in ?p=
    .replace('</head>', `
    <link rel="manifest" href="${base}/manifest.webmanifest">
    <link rel="apple-touch-icon" href="${base}/icon.png">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="${app.short}">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="theme-color" content="#080808">
    <style>html, body { background: #080808 }</style>
    <script>(function () { var p = new URLSearchParams(location.search).get('p'); if (p !== null) history.replaceState(null, '', '${base}/' + p) })()</script>
  </head>`);
  for (const must of ['lang="fr"', 'viewport-fit=cover', 'apple-touch-icon']) {
    if (!next.includes(must)) throw new Error(`Expo's index.html changed: could not add ${must}`);
  }
  writeFileSync(page, next);
}

// GitHub Pages has one 404 page for the whole site and no rewrites.
writeFileSync(join(site, '404.html'), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page introuvable</title>
<script>
var m = location.pathname.match(new RegExp('^(${SITE}/(?:${APPS.map((a) => a.folder).join('|')}))/(.+)$'));
if (m && !/\\.[a-z0-9]+$/i.test(m[2])) location.replace(m[1] + '/?p=' + encodeURIComponent(m[2] + location.search + location.hash));
</script>
</head><body style="font-family:system-ui;text-align:center;padding:48px 24px">
<h1>Page introuvable</h1><p>Page not found</p></body></html>
`);
