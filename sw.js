/* ==========================================================
   FITWIN v3 — Service Worker offline-first
   Cachea el núcleo de la app, las imágenes locales y guarda
   en caché las imágenes remotas de free-exercise-db al verlas.
   Al publicar cambios en GitHub Pages, incrementa CACHE_NAME.
   ========================================================== */

const CACHE_NAME = 'fitwin-cache-v3.4.0';
const EX_IMG_CACHE = 'fitwin-ex-img-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icon-fw-192.png',
  './icon-fw-512.png'
];

const OPTIONAL_ASSETS = [
  './icon-fw.jpeg',
  './icon.png.jpeg',
  './assets/logo.jpeg',
  './assets/muscles/pecho.jpeg',
  './assets/muscles/espalda.jpeg',
  './assets/muscles/hombros.jpeg',
  './assets/muscles/hombro-posterior.jpeg',
  './assets/muscles/trapecio.jpeg',
  './assets/muscles/lumbar.jpeg',
  './assets/muscles/biceps.jpeg',
  './assets/muscles/triceps.jpeg',
  './assets/muscles/antebrazos.jpeg',
  './assets/muscles/abdomen.jpeg',
  './assets/muscles/cuadriceps.jpeg',
  './assets/muscles/isquiotibiales.jpeg',
  './assets/muscles/gluteos.jpeg',
  './assets/muscles/pantorrillas.jpeg',
  './assets/muscles/fullbody.jpeg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      // Recursos visuales opcionales: nunca bloquean la instalación
      await Promise.allSettled(
        OPTIONAL_ASSETS.map((asset) => cache.add(asset).catch(() => null))
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME, EX_IMG_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !keep.has(key))
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Imágenes de ejercicios de free-exercise-db: cache-first + stale-while-revalidate
  if (
    url.origin === 'https://raw.githubusercontent.com' &&
    url.pathname.startsWith('/yuhonas/free-exercise-db/main/exercises/')
  ) {
    event.respondWith(
      caches.open(EX_IMG_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          const networkFetch = fetch(request)
            .then((response) => {
              if (response && response.ok) {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Navegación y manifest.json: red primero con respaldo offline en caché
  if (request.mode === 'navigate' || url.pathname.endsWith('/manifest.json')) {
    const cacheKey = url.pathname.endsWith('/manifest.json') ? './manifest.json' : './index.html';
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
          }
          return response;
        })
        .catch(() => caches.match(cacheKey))
    );
    return;
  }

  // Archivos locales: caché primero con actualización en segundo plano
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
