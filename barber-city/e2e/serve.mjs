// Serves a web build as a single-page app.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
export const serve = (port, folder) => new Promise((ready) => {
  const root = fileURLToPath(new URL(`../${folder}/`, import.meta.url));
  const server = createServer((req, res) => {
    const path = join(root, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    const file = path.startsWith(root) && existsSync(path) && statSync(path).isFile() ? path : join(root, 'index.html');
    res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream');
    createReadStream(file).pipe(res);
  }).listen(port, () => ready(server));
});

/** The way GitHub Pages does it: files, folder indexes, and one 404 page. */
export const servePages = (port, folder, base) => new Promise((ready) => {
  const root = fileURLToPath(new URL(`../${folder}/`, import.meta.url));
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = join(root, normalize(path.slice(base.length)));
    if (file.endsWith('/')) file += 'index.html';
    const found = path.startsWith(`${base}/`) && file.startsWith(root) && existsSync(file) && statSync(file).isFile();
    res.writeHead(found ? 200 : 404, { 'content-type': types[extname(found ? file : '404.html')] ?? 'application/octet-stream' });
    createReadStream(found ? file : join(root, '404.html')).pipe(res);
  }).listen(port, () => ready(server));
});
