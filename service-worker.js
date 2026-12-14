const CACHE = "study-hub-v17";
const CORE = ["./", "./index.html", "./styles.css?v=17", "./enhancements.css?v=17", "./app.js?v=17",
  "./progression.js?v=17", "./studio-art.js?v=17", "./study-ui.js?v=17", "./content/guides.js?v=17", "./manifest.webmanifest",
  "./icons/icon.svg"];
const ART = ["./art/dark-academia-cutaway.png", "./art/cottagecore-cutaway.png",
  "./art/cyberpunk-cutaway.png", "./art/kawaii-pastel-cutaway.png",
  "./art/library-three-quarter.png", "./art/observatory-three-quarter.png", "./art/supreme-court-three-quarter.png",
  "./art/student-outfits.png", "./art/student-outfits-classics.png", "./art/student-hair.png"];
const urlFor = path => new URL(path, self.registration.scope).href;
const art = new Set(ART.map(urlFor));
const assets = new Set([...CORE.map(urlFor), ...art]);
self.addEventListener("install", event => event.waitUntil(
  caches.open(CACHE).then(async cache => {
    await cache.addAll(CORE.map(path => new Request(urlFor(path), { cache: "reload" })));
    await Promise.allSettled([...art].map(url => cache.add(new Request(url, { cache: "reload" }))));
  })
));
self.addEventListener("message", event => {
  if (event.data === "activate-update") self.skipWaiting();
});
self.addEventListener("activate", event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("study-hub-") && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (!assets.has(request.url) && request.mode !== "navigate") return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && art.has(request.url)) {
        try { await cache.put(request, response.clone()); } catch {}
      }
      return response;
    }
    catch (error) {
      if (request.mode !== "navigate") throw error;
      return (await cache.match(new URL("./index.html", self.registration.scope))) || Response.error();
    }
  }));
});
