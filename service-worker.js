const CACHE = "study-hub-v18";
const CORE = ["./", "./index.html", "./styles.css?v=18", "./enhancements.css?v=18", "./app.js?v=18",
  "./progression.js?v=18", "./studio-art.js?v=18", "./study-ui.js?v=18", "./content/guides.js?v=18", "./manifest.webmanifest",
  "./icons/icon.svg", "./icons/nav-room.svg", "./icons/nav-study.svg", "./icons/nav-quest.svg", "./icons/nav-shop.svg",
  "./icons/nav-stats.svg", "./fonts/jersey-15-latin-400-normal.woff2"];
const ART = ["./art/dark-academia-cutaway.png", "./art/cottagecore-cutaway.png",
  "./art/cyberpunk-cutaway.png", "./art/kawaii-pastel-cutaway.png",
  "./art/library-three-quarter.png", "./art/observatory-three-quarter.png", "./art/supreme-court-three-quarter.png",
  "./art/looks/artist.png",
  "./art/looks/dark-academia.png",
  "./art/looks/equestrian.png",
  "./art/looks/explorer.png",
  "./art/looks/farmer.png",
  "./art/looks/gamer.png",
  "./art/looks/goth.png",
  "./art/looks/hacker.png",
  "./art/looks/kawaii.png",
  "./art/looks/light-academia.png",
  "./art/looks/minimalist.png",
  "./art/looks/punk.png",
  "./art/looks/regency.png",
  "./art/looks/skater.png",
  "./art/looks/solarpunk.png",
  "./art/looks/surfer.png",
  "./art/looks/varsity.png",
  "./art/looks/vintage.png",
  "./art/looks/witchcore.png",
  "./art/looks/y2k.png",
  "./art/pets/calico.png",
  "./art/pets/duck.png",
  "./art/pets/owl.png",
  "./art/pets/robot.png",
  "./art/icons/coin-bag.png",
  "./art/icons/coin.png",
  "./art/icons/coins.png",
  "./art/icons/espresso-elixir.png",
  "./art/icons/focus-brew.png",
  "./art/icons/matcha-potion.png",
  "./art/icons/memory-tonic.png",
  "./art/icons/notebook.png",
  "./art/icons/open-book.png",
  "./art/icons/stamina-tea.png",
  "./art/icons/study-guide.png",
  "./art/icons/tomes.png",
  "./art/furniture/lamp.png",
  "./art/furniture/planter.png",
  "./art/furniture/rug.png",
  "./art/furniture/shelf.png"];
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
