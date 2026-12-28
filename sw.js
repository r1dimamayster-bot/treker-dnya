const CACHE = 'td-web-v325';  /* бамп версії при кожному релізі — інакше клієнти не отримають оновлення */
const ASSETS = ['.', 'index.html', 'app.html', 'styles.css?v=325', 'app.js?v=325', 'game.js?v=325', 'packs.js?v=325', 'quotes.js?v=325',
  'vendor/supabase-2.121.0.js', 'cloud.js?v=325', 'profile.js?v=325', 'updates.js?v=325', 'logo.svg', 'privacy.html', 'terms.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('td-web-v') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()));
});
const staticUrls = new Set(ASSETS.map(path => new URL(path, self.location.href).href));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  url.hash = '';
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const page = req.mode === 'navigate';
  if (page) url.search = '';
  if (!staticUrls.has(url.href)) return;
  const cached = () => caches.match(url.href, { cacheName: CACHE });
  e.respondWith(page
    ? fetch(req).catch(async () => (await cached()) || Response.error())
    : cached().then(hit => hit || fetch(req)));
});
