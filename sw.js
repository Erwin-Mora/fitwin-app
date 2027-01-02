/* ==========================================================
   FITWIN v4 — Service Worker offline-first
   Cachea el núcleo de la app, las imágenes locales y guarda
   en caché las imágenes remotas de free-exercise-db al verlas.
   Al publicar cambios en GitHub Pages, incrementa CACHE_NAME.
   ========================================================== */

const CACHE_NAME = 'fitwin-cache-v4.0.15';
const ASSETS_CACHE = 'fitwin-assets-v2';
const EX_IMG_CACHE = 'fitwin-ex-img-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './css/onboarding.css',
  './css/views.css',
  './css/tokens.css?v=406',
  './css/base.css?v=406',
  './css/components.css?v=406',
  './css/onboarding.css?v=406',
  './css/views.css?v=406',
  './js/constants.js',
  './js/body-paths.js',
  './js/storage-db.js',
  './js/utils.js',
  './js/state.js',
  './js/charts.js',
  './js/onboarding.js',
  './js/home.js',
  './js/workout.js',
  './js/nutrition.js',
  './js/progress.js',
  './js/calendar.js',
  './js/main.js',
  './js/main.js?v=406',
  './data/foods.json',
  './manifest.json',
  './icon-fw-192.png',
  './icon-fw-512.png',
  './icon-fw-maskable-512.png',
  './icon-fw-192.png?v=399',
  './icon-fw-512.png?v=399',
  './icon-fw-maskable-512.png?v=399'
];

const OPTIONAL_ASSETS = [];

const MUSCLE_ASSETS = [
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
  './assets/muscles/fullbody.jpeg',
  './assets/muscles-f/pecho.jpeg',
  './assets/muscles-f/espalda.jpeg',
  './assets/muscles-f/hombros.jpeg',
  './assets/muscles-f/hombro-posterior.jpeg',
  './assets/muscles-f/trapecio.jpeg',
  './assets/muscles-f/lumbar.jpeg',
  './assets/muscles-f/biceps.jpeg',
  './assets/muscles-f/triceps.jpeg',
  './assets/muscles-f/antebrazos.jpeg',
  './assets/muscles-f/abdomen.jpeg',
  './assets/muscles-f/cuadriceps.jpeg',
  './assets/muscles-f/isquiotibiales.jpeg',
  './assets/muscles-f/gluteos.jpeg',
  './assets/muscles-f/pantorrillas.jpeg',
  './assets/muscles-f/fullbody.jpeg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then(async (cache) => {
        await cache.addAll(CORE_ASSETS);
        await Promise.allSettled(
          OPTIONAL_ASSETS.map((asset) => cache.add(asset).catch(() => null))
        );
      }),
      caches.open(ASSETS_CACHE).then(async (assetsCache) => {
        // Caché persistente de ilustraciones musculares: no se re-descarga al subir CACHE_NAME
        await Promise.allSettled(
          MUSCLE_ASSETS.map(async (asset) => {
            const exists = await assetsCache.match(asset);
            if (!exists) await assetsCache.add(asset).catch(() => null);
          })
        );
      })
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME, ASSETS_CACHE, EX_IMG_CACHE]);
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
            .catch(() => cached || Response.error());
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Ilustraciones musculares locales (M/F): caché independiente ASSETS_CACHE (cache-first)
  if (url.pathname.includes('/assets/muscles/') || url.pathname.includes('/assets/muscles-f/')) {
    event.respondWith(
      caches.open(ASSETS_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request)
            .then((response) => {
              if (response && response.ok) cache.put(request, response.clone());
              return response;
            })
            .catch(() => cached || Response.error());
        })
      )
    );
    return;
  }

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
        .catch(() => cached || Response.error());
      return cached || networkFetch;
    })
  );
});
