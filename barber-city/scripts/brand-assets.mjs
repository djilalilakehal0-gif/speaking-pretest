// Makes the icons, splash and in-app logo from assets/brand/logo.png. Run: npm run assets
import { Buffer } from 'node:buffer';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const assets = fileURLToPath(new URL('../assets/', import.meta.url));
const logo = `data:image/png;base64,${readFileSync(assets + 'brand/logo.png', 'base64')}`;
const INK = '#080808';
const BURGUNDY = '#5C1622'; // the shop app's icon, so the two are told apart at a glance
const SCISSORS = [508, 927, 260, 260]; // x, y, width, height inside the logo

const browser = await chromium.launch();
const page = await browser.newPage();

/**
 * `scale`: how much of the canvas the drawing fills. `mono`: white, with brightness as opacity.
 * `crop`: only the shape in the middle of that part of the logo, without its neighbours.
 */
async function draw(name, size, scale, { bg, mono, crop } = {}) {
  const url = await page.evaluate(async ({ logo, size, scale, bg, mono, crop, type }) => {
    const img = new Image();
    img.src = logo;
    await img.decode();
    const canvas = new OffscreenCanvas(size, size), ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    const [x, y, w, h] = crop ?? [0, 0, img.width, img.height], side = size * scale, at = (size - side) / 2;
    ctx.drawImage(img, x, y, w, h, at, at, side, side);
    if (crop) {
      const px = ctx.getImageData(0, 0, size, size), d = px.data, keep = new Set(), todo = [];
      const lit = (p) => Math.max(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) > 70;
      const mid = Math.round(size / 2), near = Math.round(size * 0.06);
      for (let v = mid - near; v <= mid + near; v++) for (let u = mid - near; u <= mid + near; u++) todo.push(v * size + u);
      while (todo.length) {
        const p = todo.pop(), u = p % size;
        if (p < 0 || p >= size * size || keep.has(p) || !lit(p)) continue;
        keep.add(p);
        if (u > 0) todo.push(p - 1);
        if (u < size - 1) todo.push(p + 1);
        todo.push(p - size, p + size);
      }
      for (let p = 0; p < size * size; p++) if (!keep.has(p)) d[p * 4 + 3] = 0;
      ctx.putImageData(px, 0, 0);
    }
    if (mono) {
      const px = ctx.getImageData(0, 0, size, size), d = px.data;
      for (let i = 0; i < d.length; i += 4) {
        const light = Math.max(d[i], d[i + 1], d[i + 2]) / 255;
        d[i + 3] *= Math.min(1, Math.max(0, (light - 0.3) / 0.35));
        d[i] = d[i + 1] = d[i + 2] = 255;
      }
      ctx.putImageData(px, 0, 0);
    }
    if (bg) {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
    }
    const blob = await canvas.convertToBlob({ type, quality: 0.92 });
    return new Promise((done) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result);
      reader.readAsDataURL(blob);
    });
  }, { logo, size, scale, bg, mono, crop, type: name.endsWith('.webp') ? 'image/webp' : 'image/png' });
  writeFileSync(assets + name, Buffer.from(url.split(',')[1], 'base64'));
}

await draw('icon.png', 1024, 0.98, { bg: INK });
// Android crops adaptive icons to a circle two thirds of the canvas wide
await draw('adaptive-foreground.png', 1024, 0.65);
await draw('adaptive-monochrome.png', 1024, 0.65, { mono: true });
await draw('splash-icon.png', 1024, 1);
await draw('notification-icon.png', 96, 1, { mono: true, crop: SCISSORS });
await draw('favicon.png', 64, 1, { bg: INK });
await draw('icon-shop.png', 1024, 0.98, { bg: BURGUNDY });
await draw('favicon-shop.png', 64, 1, { bg: BURGUNDY });
// iPhone home screen, for the web version
await draw('web-icon.png', 512, 0.98, { bg: INK });
await draw('web-icon-shop.png', 512, 0.98, { bg: BURGUNDY });
await draw('logo.webp', 840, 1);
await browser.close();
