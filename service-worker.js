/* Bump CACHE_VERSION when app files change. SAVED_CACHE holds "Save Offline" items and is never auto-deleted. */
const CACHE_VERSION = "v2.4.4";
const SHELL_CACHE = "auraprep-shell-" + CACHE_VERSION;
const SAVED_CACHE = "auraprep-saved-v1";
const SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./data/manifest.js",
  "./js/config.js",
  "./js/supabase-client.js",
  "./js/labs.js",
  "./js/app.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((c) =>
        c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("auraprep-shell-") && k !== SHELL_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const isShell = (url) =>
  SHELL.some(
    (u) => new URL(u, self.registration.scope).pathname === url.pathname,
  );

/* Network first, so new content reaches students; cache when offline or very slow. */
async function networkFirst(req) {
  const url = new URL(req.url);
  const cache = await caches.open(SHELL_CACHE);
  const network = fetch(req.url, { cache: "no-cache" }).then((res) => {
    if (res.ok && isShell(url))
      cache.put(url.origin + url.pathname, res.clone()).catch(() => {});
    return res;
  });
  network.catch(() => {});
  try {
    const first = await Promise.race([
      network,
      new Promise((r) => setTimeout(r, 3500)),
    ]);
    if (first) return first;
  } catch (err) {
    /* offline */
  }
  const hit =
    (await caches.match(req, { cacheName: SAVED_CACHE })) ||
    (await cache.match(req, { ignoreSearch: true }));
  if (hit) return hit;
  try {
    return await network;
  } catch (err) {
    return (
      (req.mode === "navigate" && (await cache.match("./index.html"))) ||
      Response.error()
    );
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.url === SDK_URL) {
    e.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === "opaque")
          cache.put(req, res.clone()).catch(() => {});
        return res;
      }),
    );
    return;
  }
  if (new URL(req.url).origin !== self.location.origin) return; // Supabase, Drive, portals: never cached here
  e.respondWith(networkFirst(req));
});
