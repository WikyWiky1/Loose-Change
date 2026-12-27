// Copyright (c) 2026 WikyWiky Studios. All rights reserved.
const CACHE = 'loose-change-1', HOME = new URL('./', self.location).href;
const EXTRA = ['manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'].map((f) => new URL(f, HOME).href);
const good = (r) => r && r.ok && !r.redirected && r.type === 'basic';
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE), page = await fetch(HOME, { cache: 'no-cache' });
  if (!good(page)) throw new Error('unavailable');
  await c.put(HOME, page);
  for (const u of EXTRA) try { const r = await fetch(u); if (good(r)) await c.put(u, r); } catch {}
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('loose-change-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET') return;
  if (url === HOME || url === HOME + 'index.html') {
    const net = fetch(HOME, { cache: 'no-cache' }).then(async (r) => { if (good(r)) await (await caches.open(CACHE)).put(HOME, r.clone()); return r; });
    e.waitUntil(net.catch(() => {}));
    e.respondWith((async () => {
      const kept = await caches.match(HOME);
      if (!kept) return net;
      const r = await Promise.race([net.catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 3000))]);
      return good(r) ? r : kept;
    })());
  } else if (EXTRA.includes(url)) e.respondWith(caches.match(url).then((r) => r || fetch(e.request)));
});
