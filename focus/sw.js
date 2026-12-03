/* Generated standalone test build. Scope-isolated caches only. */
const PREFIX = 'cognitive-training-offline-publish:' + encodeURIComponent(self.registration.scope) + ':';
const CACHE = PREFIX + "c96fd118e0b31cef";
const PATHS = ["./","./manifest.webmanifest","./icons/app-192.png","./icons/app-512.png","./icons/apple-touch-icon.png"];
const EXPECTED_SHA256 = {"./":"107665e06cfdc6d225fd1fac9ef3cc24c370f30d7bcc3ccaa83cbd2ed50d31b5","./manifest.webmanifest":"76eb0281c0e3a8120e5fc6c944fb17d9aec4ed0d808f7e033a61b9b525884f98","./icons/app-192.png":"08e8f49e153dd7618fcc418ae6d38967d8e20f0c08e4f1de58372c341b2abfca","./icons/app-512.png":"29050b816f62e8ed141e247929e373aa8d3cf9a9f68ba7b441464456219d3240","./icons/apple-touch-icon.png":"7de1247544b47f56bee748cc5dadfb918f1e2ad26c5e88887dc7c3c51d4c86b4"};
const ASSETS = PATHS.map(p => new URL(p, self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      const verified = await Promise.all(PATHS.map(async asset => {
        const url = new URL(asset, self.registration.scope).href;
        const response = await fetch(new Request(url, { credentials: 'same-origin', redirect: 'error', cache: 'reload' }));
        if (!response.ok || response.redirected || response.type === 'opaque') throw new Error('Offline asset request was not an authorized direct success');
        const bytes = await response.clone().arrayBuffer();
        const checksum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
        if (checksum !== EXPECTED_SHA256[asset]) throw new Error('Offline asset did not match this release');
        return [url, response];
      }));
      // Nothing is cached until every asset passes its expected-byte checksum.
      for (const [url, response] of verified) await cache.put(url, response);
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.open(CACHE).then(cache => cache.match(ASSETS[0]))));
  } else if (ASSETS.includes(url.href)) {
    event.respondWith(caches.open(CACHE).then(cache => cache.match(request)).then(hit => hit || fetch(request)));
  }
});
