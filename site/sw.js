// Service worker: makes the app installable and usable offline.
//
// * App files: served from the cache, refreshed in the background.
// * Catalog (data/catalog.json): network first, so prices are as fresh as
//   possible; the last downloaded copy is used without a connection.
// * Live price API and other sites (shop photos, links): always the network.
//
// VERSION is replaced by the commit id when the site is deployed, so every
// release gets a fresh cache.

const VERSION = "dev";
const CACHE = `padel-recommender-${VERSION}`;
const APP_FILES = [
  "./",
  "index.html",
  "css/app.css",
  "js/app.js",
  "js/engine.js",
  "js/i18n.js",
  "js/prices.js",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "data/catalog.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith("padel-recommender-") && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  const update = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    event.waitUntil(update);
    return cached;
  }
  return (await update) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;
  if (request.mode === "navigate" || url.pathname.endsWith("/data/catalog.json")) {
    event.respondWith(
      networkFirst(request.mode === "navigate" ? new Request(new URL("./", self.location)) : request),
    );
    return;
  }
  event.respondWith(staleWhileRevalidate(request, event));
});
