// Offline-first service worker.
//
// - Install: caches the app shell listed in precache.json (written at build
//   time by scripts/precache.ts), so the app opens offline after one visit.
// - Pages and assets: answered from the cache straight away; the network
//   refreshes the cache in the background, so the next open has any new deploy.
// - data/: never cached here. The timetables live in IndexedDB, which is the
//   offline copy, and index.json must come from the network so its hash can
//   tell the app whether anything changed.
const SHELL = 'vline-arrivals-shell';
const RUNTIME = 'vline-arrivals-runtime';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const res = await fetch('precache.json', { cache: 'no-cache' });
        if (res.ok) {
          const { version, files } = await res.json();
          const cache = await caches.open(`${SHELL}-${version}`);
          await cache.addAll(files.map((f) => new URL(f, self.registration.scope).href));
        }
      } catch {
        // No precache list (a dev build): fall back to caching as pages load.
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const shells = names.filter((n) => n.startsWith(SHELL));
      // Keep only the newest complete shell (the one just installed).
      const keep = shells.at(-1);
      await Promise.all(shells.filter((n) => n !== keep).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

// A page's first load happens before this worker can intercept anything, so
// the page sends the URLs it loaded (see main.ts) to be cached here.
self.addEventListener('message', (event) => {
  if (!Array.isArray(event.data)) return;
  const urls = event.data.filter((url) => url.startsWith(self.location.origin) && !isData(url));
  event.waitUntil(
    caches.open(RUNTIME).then((cache) => Promise.allSettled(urls.map((url) => cache.add(url))))
  );
});

function isData(url) {
  return new URL(url).pathname.startsWith(new URL('data/', self.registration.scope).pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;
  if (isData(request.url)) return; // straight to the network; IndexedDB is the offline copy

  const navigate = request.mode === 'navigate';
  event.respondWith(
    (async () => {
      const cached = navigate
        ? await caches.match(self.registration.scope, { ignoreSearch: true })
        : await caches.match(request, { ignoreVary: true, ignoreSearch: true });
      const refresh = fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(RUNTIME);
            await cache.put(navigate ? self.registration.scope : request, response.clone());
          }
          return response;
        })
        .catch(() => undefined);
      if (cached) {
        event.waitUntil(refresh);
        return cached;
      }
      return (await refresh) ?? Response.error();
    })()
  );
});
