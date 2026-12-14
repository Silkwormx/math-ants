const CACHE = "math-ants-v5";
const SHELL = [
  "./",
  "./index.html",
  "./levels.html",
  "./play.html",
  "./habitat.html",
  "./about.html",
  "./css/app.css",
  "./css/k1.css",
  "./js/k1.js",
  "./js/pages.js",
  "./js/play.js",
  "./js/problems.js",
  "./js/scenes.js",
  "./js/habitat.js",
  "./js/progress.js",
  "./js/speak.js",
  "./js/standards.js",
  "./js/teach.js",
  "./data/standards.json",
  "./data/lessons.json",
  "./manifest.json",
  "./hero-landing.jpg",
  "./hero-someday.jpg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./art/kepler_portrait.jpg",
  "./art/comet_portrait.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
