const CACHE = "study-hub-v20";
const CORE = ["./", "./index.html", "./styles.css?v=20", "./enhancements.css?v=20", "./app.js?v=20",
  "./progression.js?v=20", "./studio-art.js?v=20", "./study-ui.js?v=20", "./content/guides.js?v=20", "./manifest.webmanifest",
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
  "./art/looks/artist-f.png",
  "./art/looks/artist-m.png",
  "./art/looks/artist-nb.png",
  "./art/looks/dark-academia-f.png",
  "./art/looks/dark-academia-m.png",
  "./art/looks/dark-academia-nb.png",
  "./art/looks/equestrian-f.png",
  "./art/looks/equestrian-m.png",
  "./art/looks/equestrian-nb.png",
  "./art/looks/explorer-f.png",
  "./art/looks/explorer-m.png",
  "./art/looks/explorer-nb.png",
  "./art/looks/farmer-f.png",
  "./art/looks/farmer-m.png",
  "./art/looks/farmer-nb.png",
  "./art/looks/gamer-f.png",
  "./art/looks/gamer-m.png",
  "./art/looks/gamer-nb.png",
  "./art/looks/goth-f.png",
  "./art/looks/goth-m.png",
  "./art/looks/goth-nb.png",
  "./art/looks/hacker-f.png",
  "./art/looks/hacker-m.png",
  "./art/looks/hacker-nb.png",
  "./art/looks/kawaii-f.png",
  "./art/looks/kawaii-m.png",
  "./art/looks/kawaii-nb.png",
  "./art/looks/light-academia-f.png",
  "./art/looks/light-academia-m.png",
  "./art/looks/light-academia-nb.png",
  "./art/looks/minimalist-f.png",
  "./art/looks/minimalist-m.png",
  "./art/looks/minimalist-nb.png",
  "./art/looks/punk-f.png",
  "./art/looks/punk-m.png",
  "./art/looks/punk-nb.png",
  "./art/looks/regency-f.png",
  "./art/looks/regency-m.png",
  "./art/looks/regency-nb.png",
  "./art/looks/skater-f.png",
  "./art/looks/skater-m.png",
  "./art/looks/skater-nb.png",
  "./art/looks/solarpunk-f.png",
  "./art/looks/solarpunk-m.png",
  "./art/looks/solarpunk-nb.png",
  "./art/looks/surfer-f.png",
  "./art/looks/surfer-m.png",
  "./art/looks/surfer-nb.png",
  "./art/looks/varsity-f.png",
  "./art/looks/varsity-m.png",
  "./art/looks/varsity-nb.png",
  "./art/looks/vintage-f.png",
  "./art/looks/vintage-m.png",
  "./art/looks/vintage-nb.png",
  "./art/looks/witchcore-f.png",
  "./art/looks/witchcore-m.png",
  "./art/looks/witchcore-nb.png",
  "./art/looks/y2k-f.png",
  "./art/looks/y2k-m.png",
  "./art/looks/y2k-nb.png",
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
