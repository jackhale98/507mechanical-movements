/* Offline cache: everything the app needs is precached on install, then served cache-first. */
const VERSION = 'mm507-v62';
const PLATES = 'mm507-plates-v2';
const FILES = [
  './', 'index.html', 'app.css', 'manifest.webmanifest',
  'js/planck.min.js', 'js/mech.js', 'js/view3d.js', 'js/three.module.min.js', 'js/scenes.js', 'js/scenes-escapements.js', 'js/scenes-fixes-a.js', 'js/scenes-fixes-b.js', 'js/scenes-061.js', 'js/scenes-091.js', 'js/scenes-121.js', 'js/data.js', 'js/notes.js', 'js/tune.js', 'js/app.js',
  'fonts/barlow-condensed-latin-500-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2',
  'fonts/source-serif-4-latin-400-normal.woff2', 'fonts/source-serif-4-latin-400-italic.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== PLATES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const store = new URL(req.url).pathname.includes('/plates/') ? PLATES : VERSION;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(store).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => req.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});

// fill the plate cache in the background so every engraving is there offline
self.addEventListener('message', e => {
  if (e.data !== 'warm') return;
  e.waitUntil(caches.open(PLATES).then(async c => {
    const list = await fetch('plates/index.json').then(r => r.json()).catch(() => []);
    for (let i = 0; i < list.length; i += 8) {
      await Promise.all(list.slice(i, i + 8).map(async u => { if (!(await c.match(u))) { try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (err) {} } }));
    }
  }));
});
