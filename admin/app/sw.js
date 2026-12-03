// Service worker de SSB Admin. Rutas relativas: funciona en la raíz del dominio o en una subcarpeta.
const CACHE_PREFIX = "ssb-admin-";
const CACHE_NAME = CACHE_PREFIX + "v4";
const LEGACY_PREFIX = "ssb-admin-app-";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/ssb-192.png", "./icons/ssb-512.png"];
const ARTWORK = [
  "./logos/landscaping/landscaping-01-homestead.png",
  "./logos/landscaping/landscaping-02-riverdale.png",
  "./logos/landscaping/landscaping-03-riverdale.png",
  "./logos/landscaping/landscaping-04-homestead.png",
  "./logos/landscaping/landscaping-05-summit.png",
  "./logos/landscaping/landscaping-06-precision.png",
  "./logos/landscaping/landscaping-07-stonebrook.png",
  "./logos/landscaping/landscaping-08-greenleaf.png",
  "./logos/landscaping/landscaping-09-horizon.png",
  "./logos/landscaping/landscaping-10-evergreen.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE);
    // Las imágenes opcionales nunca deben impedir que la app se instale.
    await Promise.allSettled(ARTWORK.map(url => cache.add(url)));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key !== CACHE_NAME && (key.startsWith(CACHE_PREFIX) || key.startsWith(LEGACY_PREFIX)))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data === "ACTIVATE_UPDATE") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // Páginas: primero la red (para recibir actualizaciones), y sin conexión la copia guardada.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./", copy));
        }
        return response;
      } catch {
        return (await caches.match("./")) || (await caches.match("./index.html")) || Response.error();
      }
    })());
    return;
  }

  // Archivos: primero la copia guardada, luego la red.
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
