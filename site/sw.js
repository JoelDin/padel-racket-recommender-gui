// Service worker: makes the app installable and usable offline.
//
// * App files and catalog: network first, so the page, its scripts and the
//   prices always come from the same (latest) release; the last downloaded
//   copy is used without a connection.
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
      // "reload" skips the browser's HTTP cache, which could hold the previous release.
      .then((cache) => cache.addAll(APP_FILES.map((file) => new Request(file, { cache: "reload" }))))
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
    // "no-cache": always ask the server (a cheap 304 when nothing changed), so the
    // page and its scripts never mix two releases.
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;
  const target = request.mode === "navigate" ? new Request(new URL("./", self.location)) : request;
  event.respondWith(networkFirst(target));
});
