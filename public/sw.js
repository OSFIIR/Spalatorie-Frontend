const CACHE_VERSION = 'spalatorie-shell-v3';
const APP_SHELL = ['/', '/manifest.webmanifest', '/logo-osfiir.svg', '/favicon.ico', '/icons/apple-touch-icon.png', '/icons/icon-192.png', '/icons/icon-512.png'];
const PRIVATE_PATH_PREFIXES = ['/api/', '/ws'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || PRIVATE_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Copia se face înainte de a întoarce răspunsul: după ce browserul îl citește, nu mai poate fi copiat.
          // Păstrăm doar pagini HTML, nu și `robots.txt` sau `llms.txt` deschise direct în tab.
          if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put('/', copy));
          }
          return response;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) =>
      cached ||
      fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        }
        return response;
      }),
    ),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
