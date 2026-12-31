const CACHE = 'td-web-v346';  /* бамп версії при кожному релізі — інакше клієнти не отримають оновлення */
const ASSETS = ['.', 'index.html', 'app.html', 'styles.css?v=346', 'app.js?v=346', 'game.js?v=346', 'snow.js?v=346', 'packs.js?v=346', 'quotes.js?v=346',
  'bg-presets/bg1.jpg','bg-presets/bg2.jpg','bg-presets/bg3.jpg','bg-presets/bg4.jpg','bg-presets/bg5.jpg','bg-presets/bg6.jpg','bg-presets/bg7.jpg',
  'vendor/supabase-2.121.0.js', 'cloud.js?v=346', 'profile.js?v=346', 'updates.js?v=346', 'logo.svg', 'privacy.html', 'terms.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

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
