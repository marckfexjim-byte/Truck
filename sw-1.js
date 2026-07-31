const CACHE_NAME = 'ruta-pesada-v1';
const APP_SHELL = [
  './ruta-pesada.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(()=>{})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Cache-first para el shell de la app, mapas y fuentes (para que funcione con conexión débil).
// Nunca se cachean búsquedas de destino ni cálculo de rutas: esos siempre necesitan datos en vivo.
self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (url.includes('nominatim.openstreetmap.org') || url.includes('router.project-osrm.org')) {
    return; // siempre red, nunca caché
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(()=>{});
        }
        return res;
      }).catch(() => cached);
    })
  );
});
