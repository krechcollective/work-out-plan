// Keeps a copy of the app on the phone so it opens without a connection.
// Online, the newest version is used; the copy steps in after 3 seconds or when offline.
const CACHE = 'workout-tracker-v3';
const FILES = ['./', 'app.js', 'store.js', 'logic.js', 'plan.js', 'moves.js', 'style.css', 'geist.woff2', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('workout-tracker-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const fresh = fetch(e.request).then(async (r) => { if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone()); return r; });
  e.waitUntil(fresh.catch(() => {}));
  const saved = () => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }));
  const slow = new Promise((ok) => setTimeout(ok, 3000)).then(saved).then((r) => r ?? fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) ?? Response.error()));
});
