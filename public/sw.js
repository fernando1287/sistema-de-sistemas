// Service worker de Sistema SSB. Rutas relativas: funciona en la raíz del dominio o en una subcarpeta.
const CACHE_PREFIX = "ssb-clientes-";
const CACHE_NAME = CACHE_PREFIX + "v5";
const LEGACY_PREFIX = "ssb-app-";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/ssb-192.png", "./icons/ssb-512.png"];
const ARTWORK = [
  "./modulos/inventario/",
  "./modulos/inventario/app.js",
  "./modulos/inventario/style.css",
  "./modulos/inventario/catalogos/herramientas/carpinteria.json",
  "./modulos/inventario/catalogos/materiales/carpinteria.json",
  "./modulos/inventario/catalogos/herramientas/fotos/001.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/002.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/003.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/004.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/005.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/006.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/007.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/008.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/009.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/010.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/011.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/012.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/013.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/014.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/015.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/016.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/017.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/018.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/019.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/020.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/021.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/022.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/023.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/024.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/025.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/026.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/027.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/028.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/029.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/030.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/031.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/032.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/033.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/034.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/035.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/036.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/037.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/038.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/039.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/040.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/041.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/042.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/043.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/044.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/045.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/046.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/047.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/048.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/049.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/050.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/051.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/052.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/053.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/054.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/055.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/056.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/057.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/058.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/059.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/060.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/061.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/062.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/063.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/064.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/065.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/066.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/067.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/068.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/069.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/070.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/071.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/072.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/073.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/074.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/075.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/076.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/077.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/078.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/079.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/080.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/081.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/082.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/083.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/084.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/085.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/086.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/087.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/088.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/089.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/090.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/091.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/092.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/093.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/094.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/095.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/096.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/097.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/098.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/099.jpg",
  "./modulos/inventario/catalogos/herramientas/fotos/100.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/001.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/002.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/003.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/004.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/005.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/006.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/007.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/008.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/009.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/010.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/011.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/012.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/013.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/014.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/015.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/016.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/017.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/018.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/019.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/020.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/021.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/022.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/023.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/024.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/025.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/026.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/027.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/028.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/029.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/030.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/031.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/032.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/033.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/034.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/035.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/036.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/037.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/038.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/039.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/040.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/041.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/042.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/043.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/044.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/045.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/046.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/047.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/048.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/049.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/050.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/051.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/052.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/053.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/054.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/055.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/056.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/057.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/058.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/059.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/060.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/061.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/062.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/063.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/064.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/065.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/066.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/067.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/068.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/069.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/070.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/071.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/072.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/073.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/074.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/075.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/076.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/077.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/078.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/079.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/080.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/081.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/082.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/083.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/084.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/085.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/086.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/087.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/088.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/089.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/090.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/091.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/092.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/093.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/094.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/095.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/096.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/097.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/098.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/099.jpg",
  "./modulos/inventario/catalogos/materiales/fotos/100.jpg",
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
    // Cada página se guarda con su propia dirección (la app principal y los módulos, como el inventario).
    const url = new URL(request.url);
    const scopePath = new URL("./", self.registration.scope).pathname;
    const isRoot = url.pathname === scopePath || url.pathname === scopePath + "index.html";
    const cacheKey = isRoot ? "./" : url.origin + url.pathname;
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(cacheKey, copy));
        }
        return response;
      } catch {
        return (await caches.match(cacheKey)) || (isRoot ? (await caches.match("./index.html")) : null) || Response.error();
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
