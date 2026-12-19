const version = "buildmart-v2";
const base = new URL(self.registration.scope);
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll([
        "./",
        "./storefront.js",
        "./mobile.js",
        "./common.js",
        "./style.css",
        "./assets/all.min.css",
        "./manifest.webmanifest",
        "./assets/icon192.png",
      ]);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("buildmart-") && k !== version) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url),
    path = u.pathname.slice(base.pathname.length);
  if (
    e.request.method !== "GET" ||
    u.origin !== base.origin ||
    !u.pathname.startsWith(base.pathname) ||
    !/^($|index\.html$|storefront\.js$|style\.css$|common\.js$|mobile\.js$|api\/site$|assets\/|manifest\.webmanifest$)/.test(
      path,
    )
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(version);
      try {
        const result = await fetch(e.request);
        if (result.ok && !e.request.headers.get("X-Admin-Key")) await cache.put(e.request, result.clone());
        return result;
      } catch {
        return (await cache.match(e.request)) || Response.error();
      }
    })(),
  );
});
