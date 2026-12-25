// Draws the icon, splash and favicon from the logo. Run: npm run assets
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = fileURLToPath(new URL('../assets/', import.meta.url));
const TOWERS = [0.52, 0.8, 1, 0.68, 0.42];

function skyline(h, mono) {
  const w = h * 0.15, step = w * 1.58, bands = [[1.5, '#D2AE62'], [0.7, '#080808'], [0.32, '#FAF8F4'], [0.7, '#080808']];
  let body = '';
  TOWERS.forEach((t, i) => {
    const x = i * step + w * 0.15, H = h * t, y0 = h - H, cap = w * 0.5, r = cap * 0.7;
    const cx = x - w * 0.15, cw = w * 1.3, fill = mono ? '#fff' : 'url(#g)';
    let stripes = `<rect x="${x}" y="${y0 + cap}" width="${w}" height="${H - 2 * cap}" fill="${mono ? 'none' : '#080808'}"/>`;
    for (let y = y0 + cap - w * 0.9, k = 0; y < h; k++) {
      const [b, c] = bands[k % 4], s = w * 0.9;
      if (!mono || k % 4 === 0) stripes += `<polygon fill="${mono ? '#fff' : c}" points="${x},${y + s} ${x + w},${y} ${x + w},${y + b * w} ${x},${y + s + b * w}"/>`;
      y += b * w;
    }
    body += `<clipPath id="c${i}"><rect x="${x}" y="${y0 + cap}" width="${w}" height="${H - 2 * cap}"/></clipPath><g clip-path="url(#c${i})">${stripes}</g>`;
    if (!mono) body += `<rect x="${x}" y="${y0 + cap}" width="${w}" height="${H - 2 * cap}" fill="url(#s)"/>`;
    body += `<path fill="${fill}" d="M${cx},${y0 + cap} V${y0 + r} Q${cx},${y0} ${cx + r},${y0} H${cx + cw - r} Q${cx + cw},${y0} ${cx + cw},${y0 + r} V${y0 + cap} Z"/>`;
    body += `<path fill="${fill}" d="M${cx},${h - cap} V${h - r} Q${cx},${h} ${cx + r},${h} H${cx + cw - r} Q${cx + cw},${h} ${cx + cw},${h - r} V${h - cap} Z"/>`;
  });
  const width = step * 4 + w * 1.3;
  return { width, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}"><defs>
    <linearGradient id="g"><stop offset="0" stop-color="#F1DEA6"/><stop offset=".35" stop-color="#D2AE62"/><stop offset=".7" stop-color="#A9803A"/><stop offset="1" stop-color="#E0C27C"/></linearGradient>
    <linearGradient id="s"><stop offset="0" stop-opacity=".5"/><stop offset=".32" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-opacity=".05"/><stop offset="1" stop-opacity=".55"/></linearGradient></defs>${body}</svg>` };
}

const browser = await chromium.launch();
async function draw(name, size, scale, { bg = 'transparent', mono = false } = {}) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:${bg}">${skyline(size * scale, mono).svg}</body>`);
  await page.screenshot({ path: out + name, omitBackground: bg === 'transparent' });
  await page.close();
}
await draw('icon.png', 1024, 0.62, { bg: '#080808' });
await draw('adaptive-foreground.png', 1024, 0.42);
await draw('adaptive-monochrome.png', 1024, 0.42, { mono: true });
await draw('splash-icon.png', 1024, 0.8);
await draw('notification-icon.png', 96, 0.9, { mono: true });
await draw('favicon.png', 64, 0.86, { bg: '#080808' });
await browser.close();
