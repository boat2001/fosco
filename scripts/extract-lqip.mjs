// Extracts one average colour per image in client/public/media, so photographs
// fade up from their own tone instead of popping in over white. The result is a
// ~4 KB JSON map — the perceptual win of a blur-up placeholder without shipping
// 175 base64 thumbnails.
//
// Usage: node scripts/extract-lqip.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'client', 'public');
const OUT = path.join(ROOT, 'client', 'src', 'data', 'lqip.json');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9412;
const CDP_PORT = 9413;

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Every image under public/media, as a site-absolute URL. */
async function collect(dir, base = '/media') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await collect(full, `${base}/${entry.name}`)));
    else if (MIME[path.extname(entry.name).toLowerCase()]) out.push(`${base}/${entry.name}`);
  }
  return out;
}

// A same-origin static server: reading canvas pixels from file:// images taints
// the canvas, so the images and the page have to share an origin.
const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end('<!doctype html><meta charset="utf-8"><title>lqip</title>');
  }
  const file = path.join(PUBLIC, path.normalize(url).replace(/^[\/]+/, ''));
  if (!file.startsWith(PUBLIC)) {
    res.writeHead(403);
    return res.end();
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});

const images = await collect(path.join(PUBLIC, 'media'));
console.log(`${images.length} images to sample`);

await new Promise((r) => server.listen(PORT, r));

const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${process.env.TEMP}/fosco-lqip`,
  'about:blank',
]);

let ws;
try {
  let target = null;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(400);
    try {
      const list = await (await fetch(`http://localhost:${CDP_PORT}/json`)).json();
      target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    } catch { /* not ready */ }
  }
  if (!target) throw new Error('DevTools endpoint unreachable');

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  let id = 0;
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const msgId = ++id;
      const onMsg = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id !== msgId) return;
        ws.removeEventListener('message', onMsg);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      };
      ws.addEventListener('message', onMsg);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });

  await send('Page.enable');
  await send('Page.navigate', { url: `http://localhost:${PORT}/` });
  await sleep(600);

  // Drawing into a 1x1 canvas makes the browser downsample the whole image,
  // which yields its average colour in a single getImageData call.
  const expression = `(async () => {
    const list = ${JSON.stringify(images)};
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const out = {};
    for (const src of list) {
      try {
        const img = new Image();
        img.src = src;
        await img.decode();
        ctx.clearRect(0, 0, 1, 1);
        ctx.drawImage(img, 0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        out[src] = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* unreadable image, skipped */ }
    }
    return JSON.stringify(out);
  })()`;

  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.text || 'evaluation failed');

  const map = JSON.parse(result.value);
  const sorted = Object.fromEntries(Object.keys(map).sort().map((k) => [k, map[k]]));
  await writeFile(OUT, JSON.stringify(sorted, null, 0) + '\n');

  const missing = images.filter((s) => !map[s]);
  const { size } = await stat(OUT);
  console.log(`wrote ${path.relative(ROOT, OUT)} — ${Object.keys(map).length} colours, ${(size / 1024).toFixed(1)} KB`);
  if (missing.length) console.warn(`could not sample ${missing.length}: ${missing.slice(0, 5).join(', ')}`);
} finally {
  ws?.close();
  edge.kill();
  server.close();
}
