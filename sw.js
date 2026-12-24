// Laat afgelaaide verhale sonder internet werk. js/aflaai.js vul die kasse; hierdie lêer lees net daaruit.
const VOOR = "verhale-ontdek:"; // die domein word met ander werwe gedeel, so raak net ons eie kasse
const WAG = 4000;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

async function uitKas(adres) {
  const u = new URL(adres);
  u.search = u.hash = "";
  if (u.pathname.endsWith("/")) u.pathname += "index.html";
  const kasse = await Promise.all((await caches.keys()).filter((n) => n.startsWith(VOOR)).map((n) => caches.open(n)));
  for (const k of kasse) {
    const r = await k.match(u.href, { ignoreVary: true });
    if (r) return r;
  }
  // Net een grootte van elke prent is afgelaai; enige grootte is goed genoeg.
  const stam = u.pathname.match(/^(.*-)\d+\.webp$/)?.[1];
  if (!stam) return null;
  for (const k of kasse) {
    for (const q of await k.keys()) {
      const p = new URL(q.url).pathname;
      if (p.startsWith(stam) && /^\d+\.webp$/.test(p.slice(stam.length))) return k.match(q, { ignoreVary: true });
    }
  }
  return null;
}

// Bladsye, kode en teks: eers die internet, sodat regstellings dadelik wys. Anders die kas.
async function eersNet(req) {
  const net = fetch(req);
  net.catch(() => {});
  try {
    return await Promise.race([net, new Promise((_, nee) => setTimeout(nee, WAG, new Error("stadig")))]);
  } catch {
    const r = await uitKas(req.url);
    if (r) return r;
    try {
      return await net;
    } catch (fout) {
      if (req.mode === "navigate") return Response.redirect(new URL("vanlyn.html", self.registration.scope).href);
      throw fout;
    }
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("X-Laai") || !req.url.startsWith(self.registration.scope)) return;
  const prent = new URL(req.url).pathname.includes("/beelde/");
  e.respondWith(prent ? uitKas(req.url).then((r) => r ?? fetch(req)) : eersNet(req));
});
