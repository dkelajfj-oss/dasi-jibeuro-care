const prefix = 'dahome-reservation-demo-';
const name = prefix + '__REVISION__';
const files = ['__ASSET_LIST__'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(files)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== name);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
// Serve only a fixed set of public assets. Never store API traffic or user input.
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !files.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    const cached = await cache.match(url.pathname);
    return cached || fetch(request);
  })());
});
