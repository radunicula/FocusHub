// GENERATED FILE — do not edit. Edit src/sw.template.js and run `npm run build:sw`.
const CACHE_VERSION = "c7f99d7729f8";
const SHELL_CACHE = `focushub-shell-${CACHE_VERSION}`;
const IMAGE_CACHE = 'focushub-images';
const WEATHER_CACHE = 'focushub-weather';
const PRECACHE_URLS = [
  "./",
  "app.js",
  "favicon.svg",
  "icons/icon-128.png",
  "icons/icon-16.png",
  "icons/icon-48.png",
  "index.html",
  "manifest.webmanifest",
  "styles.css",
  "vendor/fonts.css",
  "vendor/fonts/inter-latin-1.woff2",
  "vendor/fonts/inter-latin-ext-0.woff2",
  "vendor/fonts/jetbrains-mono-latin-3.woff2",
  "vendor/fonts/jetbrains-mono-latin-ext-2.woff2",
  "vendor/tailwind.css"
];
const MAX_IMAGE_ENTRIES = 30;
const WEATHER_HOSTS = ['api.open-meteo.com', 'api.msn.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((c) => c.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('focushub-shell-') && k !== SHELL_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

function isWeatherRequest(url) {
  return WEATHER_HOSTS.includes(url.hostname) || url.hostname.endsWith('.workers.dev');
}

function isImageRequest(request, url) {
  return (
    request.destination === 'image' ||
    url.hostname === 'images.unsplash.com' ||
    (url.hostname === 'www.google.com' && url.pathname.startsWith('/s2/favicons'))
  );
}

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i += 1) {
    await cache.delete(keys[i]);
  }
}

async function networkFirst(request, cacheName, ignoreSearch = false) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) await cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch });
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request, cacheName, max) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res && (res.ok || res.type === 'opaque')) {
    await cache.put(request, res.clone());
    trimCache(cacheName, max);
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(request, SHELL_CACHE, true));
    return;
  }
  if (isWeatherRequest(url)) {
    event.respondWith(networkFirst(request, WEATHER_CACHE));
    return;
  }
  if (isImageRequest(request, url)) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE, MAX_IMAGE_ENTRIES));
  }
});
