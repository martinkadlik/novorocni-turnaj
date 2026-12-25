// Stránka se bere ze sítě, bez signálu nebo při slabém z mezipaměti. Skóre si ukládá app.js.
const CACHE = 'turnaj-v1';
const FILES = ['./', 'style.css', 'app.js', 'theme.js', 'api.js', 'config.js', 'data.js', 'i18n.js', 'standings.js', 'manifest.webmanifest',
  'fonts/anton-latin.woff2', 'fonts/anton-latin-ext.woff2',
  ...['klub', '50-let', 'qr', 'icon-192', 'frydek-mistek', 'opava', 'koprivnice', 'vrchlabi', 'warriors', 'poznan'].map((n) => `img/${n}.png`)];

let slowAt = 0;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /\/(rest|auth)\/v1\//.test(url.pathname)) return;
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  let done = false;
  const network = fetch(e.request).then((res) => {
    done = true;
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  // Když signál jen vázne, po 3 sekundách stačí uložená kopie a další soubory na síť 10 sekund nečekají.
  const wait = Date.now() - slowAt < 10000 ? 0 : 3000;
  const slow = new Promise((r) => setTimeout(r, wait)).then(() => { if (wait && !done) slowAt = Date.now(); return cached(); }).then((hit) => hit ?? network);
  e.respondWith(Promise.race([network, slow]).catch(async () => (await cached()) ?? Response.error()));
});
