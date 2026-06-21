const CACHE_NAME = "pnp-connect-v3";
const ASSETS = [
  "/citizen/index.html",
  "/citizen/nearest-station.html",
  "/citizen/scanning.html",
  "/citizen/call-send-location.html",
  "/assets/css/style.css",
  "/assets/js/app.js",
  "/assets/images/logo.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Network-first falling back to cache strategy
self.addEventListener("fetch", (e) => {
  e.respondWith(
    fetch(e.request)
      .then((response) => {
        // If valid network response, update the cache
        if (response && response.status === 200 && e.request.method === "GET") {
          const cacheCopy = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(e.request, cacheCopy);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache if network request fails
        return caches.match(e.request);
      })
  );
});
