// Offline support (ADR-0010). The build fills in VERSION and FILES: see vite.config.ts.
const VERSION = '__VERSION__';
const FILES = ['__FILES__'];
const PREFIX = 'guitar-smash-';
const CACHE = PREFIX + VERSION;
const PAGE = './index.html';
const SLOW_MS = 3000;

self.addEventListener('install', (event) => {
  // All files or none, so a half-downloaded version is never used.
  const files = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => names.filter((name) => name.startsWith(PREFIX) && name !== CACHE))
      .then((old) => Promise.all(old.map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

const isApp = ({ url }) => /\/(index\.html)?$/.test(new URL(url).pathname);

/** The newest page when online. The saved one when offline, or when the network is slow or failing. */
async function page(request) {
  const saved = await caches.open(CACHE).then((cache) => cache.match(PAGE));
  const fresh = fetch(request);
  if (!saved) return fresh;
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS, saved));
  const usable = fresh.then((response) => (response.ok ? response : saved)).catch(() => saved);
  return Promise.race([usable, slow]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    request.mode === 'navigate' && isApp(request)
      ? page(request)
      : caches
          .open(CACHE)
          .then((cache) => cache.match(request))
          .then((saved) => saved ?? fetch(request)),
  );
});
