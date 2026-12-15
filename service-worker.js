const CACHE = "study-hub-v21";
const CORE = ["./", "./index.html", "./styles.css?v=21", "./enhancements.css?v=21", "./app.js?v=21",
  "./progression.js?v=21", "./studio-art.js?v=21", "./study-ui.js?v=21", "./content/guides.js?v=21", "./manifest.webmanifest",
  "./icons/icon.svg", "./icons/nav-room.svg", "./icons/nav-study.svg", "./icons/nav-quest.svg", "./icons/nav-shop.svg",
  "./icons/nav-stats.svg", "./fonts/jersey-15-latin-400-normal.woff2"];
const ART = [
  "./art/supreme-court-three-quarter.png",
  "./art/rooms/artist-1.png",
  "./art/rooms/artist-2.png",
  "./art/rooms/artist-3.png",
  "./art/rooms/cottagecore-1.png",
  "./art/rooms/cottagecore-2.png",
  "./art/rooms/cottagecore-3.png",
  "./art/rooms/dark-academia-1.png",
  "./art/rooms/dark-academia-2.png",
  "./art/rooms/dark-academia-3.png",
  "./art/rooms/equestrian-1.png",
  "./art/rooms/equestrian-2.png",
  "./art/rooms/equestrian-3.png",
  "./art/rooms/explorer-1.png",
  "./art/rooms/explorer-2.png",
  "./art/rooms/explorer-3.png",
  "./art/rooms/gamer-1.png",
  "./art/rooms/gamer-2.png",
  "./art/rooms/gamer-3.png",
  "./art/rooms/goth-1.png",
  "./art/rooms/goth-2.png",
  "./art/rooms/goth-3.png",
  "./art/rooms/hacker-1.png",
  "./art/rooms/hacker-2.png",
  "./art/rooms/hacker-3.png",
  "./art/rooms/kawaii-1.png",
  "./art/rooms/kawaii-2.png",
  "./art/rooms/kawaii-3.png",
  "./art/rooms/light-academia-1.png",
  "./art/rooms/light-academia-2.png",
  "./art/rooms/light-academia-3.png",
  "./art/rooms/minimalist-1.png",
  "./art/rooms/minimalist-2.png",
  "./art/rooms/minimalist-3.png",
  "./art/rooms/punk-1.png",
  "./art/rooms/punk-2.png",
  "./art/rooms/punk-3.png",
  "./art/rooms/regency-1.png",
  "./art/rooms/regency-2.png",
  "./art/rooms/regency-3.png",
  "./art/rooms/skater-1.png",
  "./art/rooms/skater-2.png",
  "./art/rooms/skater-3.png",
  "./art/rooms/solarpunk-1.png",
  "./art/rooms/solarpunk-2.png",
  "./art/rooms/solarpunk-3.png",
  "./art/rooms/surfer-1.png",
  "./art/rooms/surfer-2.png",
  "./art/rooms/surfer-3.png",
  "./art/rooms/varsity-1.png",
  "./art/rooms/varsity-2.png",
  "./art/rooms/varsity-3.png",
  "./art/rooms/vintage-1.png",
  "./art/rooms/vintage-2.png",
  "./art/rooms/vintage-3.png",
  "./art/rooms/witchcore-1.png",
  "./art/rooms/witchcore-2.png",
  "./art/rooms/witchcore-3.png",
  "./art/rooms/y2k-1.png",
  "./art/rooms/y2k-2.png",
  "./art/rooms/y2k-3.png",
  "./art/looks/artist-1.png",
  "./art/looks/artist-2.png",
  "./art/looks/artist-3.png",
  "./art/looks/dark-academia-1.png",
  "./art/looks/dark-academia-2.png",
  "./art/looks/dark-academia-3.png",
  "./art/looks/equestrian-1.png",
  "./art/looks/equestrian-2.png",
  "./art/looks/equestrian-3.png",
  "./art/looks/explorer-1.png",
  "./art/looks/explorer-2.png",
  "./art/looks/explorer-3.png",
  "./art/looks/farmer-1.png",
  "./art/looks/farmer-2.png",
  "./art/looks/farmer-3.png",
  "./art/looks/gamer-1.png",
  "./art/looks/gamer-2.png",
  "./art/looks/gamer-3.png",
  "./art/looks/goth-1.png",
  "./art/looks/goth-2.png",
  "./art/looks/goth-3.png",
  "./art/looks/hacker-1.png",
  "./art/looks/hacker-2.png",
  "./art/looks/hacker-3.png",
  "./art/looks/kawaii-1.png",
  "./art/looks/kawaii-2.png",
  "./art/looks/kawaii-3.png",
  "./art/looks/light-academia-1.png",
  "./art/looks/light-academia-2.png",
  "./art/looks/light-academia-3.png",
  "./art/looks/minimalist-1.png",
  "./art/looks/minimalist-2.png",
  "./art/looks/minimalist-3.png",
  "./art/looks/punk-1.png",
  "./art/looks/punk-2.png",
  "./art/looks/punk-3.png",
  "./art/looks/regency-1.png",
  "./art/looks/regency-2.png",
  "./art/looks/regency-3.png",
  "./art/looks/skater-1.png",
  "./art/looks/skater-2.png",
  "./art/looks/skater-3.png",
  "./art/looks/solarpunk-1.png",
  "./art/looks/solarpunk-2.png",
  "./art/looks/solarpunk-3.png",
  "./art/looks/surfer-1.png",
  "./art/looks/surfer-2.png",
  "./art/looks/surfer-3.png",
  "./art/looks/varsity-1.png",
  "./art/looks/varsity-2.png",
  "./art/looks/varsity-3.png",
  "./art/looks/vintage-1.png",
  "./art/looks/vintage-2.png",
  "./art/looks/vintage-3.png",
  "./art/looks/witchcore-1.png",
  "./art/looks/witchcore-2.png",
  "./art/looks/witchcore-3.png",
  "./art/looks/y2k-1.png",
  "./art/looks/y2k-2.png",
  "./art/looks/y2k-3.png",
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
