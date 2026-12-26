const CACHE_NAME = "zakup-pwa-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith("zakup-pwa-") && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const appPath = new URL("./", self.registration.scope).pathname;

  if (
    request.method !== "GET" ||
    new URL(request.url).origin !== self.location.origin ||
    !new URL(request.url).pathname.startsWith(appPath)
  ) {
    return;
  }

  const networkResponse = fetch(request);
  event.waitUntil(
    networkResponse.then((response) => {
      if (!response.ok) {
        return;
      }

      return caches.open(CACHE_NAME)
        .then((cache) => cache.put(request, response.clone()));
    }, () => undefined)
  );

  event.respondWith(
    networkResponse.catch(async () => {
      const cachedResponse = await caches.match(request);
      if (cachedResponse) {
        return cachedResponse;
      }

      if (request.mode === "navigate") {
        const offlinePage = await caches.match("./index.html");
        if (offlinePage) {
          return offlinePage;
        }
      }

      return Response.error();
    })
  );
});
