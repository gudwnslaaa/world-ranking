// 서비스 워커: 한 번 본 페이지·글꼴·데이터를 보관해 인터넷이 끊겨도 열리게 함 (빌드가 만든 파일, 원본은 tools/sw.js)
// 버전 1cd8f0f0c5
const C = "wr-v1";
const SHELL = ["/", "/all/", "/play/", "/saved/", "/offline/", "/site.css", "/app.js", "/games.js", "/card.js", "/data.json", "/favicon.svg", "/manifest.json", "/icons/icon-192.png"];
const FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

const put = async (key, res) => { if (res.ok) await (await caches.open(C)).put(key, res); };

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(Promise.all(SHELL.map(u => fetch(u, { cache: "reload" }).then(r => put(u, r)).catch(() => {}))));
});
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

// 첫 방문 때는 서비스 워커보다 페이지가 먼저 열리므로, 그때 쓴 페이지·글꼴 주소를 받아 보관
self.addEventListener("message", e => {
  const urls = (e.data && e.data.keep) || [];
  e.waitUntil(Promise.all(urls.map(async u => {
    const x = new URL(u, self.location.origin), own = x.origin === self.location.origin;
    if (!own && !FONT.test(x.href)) return;
    const key = own ? x.origin + x.pathname : x.href;
    if (await caches.match(key)) return;
    await fetch(key, own ? {} : { mode: "cors" }).then(r => put(key, r)).catch(() => {});
  })));
});

self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== "GET") return;
  if (FONT.test(u.href)) { // 글꼴: 보관한 것 먼저
    e.respondWith((async () => (await caches.match(u.href)) || fetch(q).then(r => { if (r.type !== "opaque") e.waitUntil(put(u.href, r.clone())); return r; }))());
    return;
  }
  if (u.origin !== self.location.origin || /^\/(api|admin)(\/|$)/.test(u.pathname)) return;
  // 나머지: 새 내용 먼저, 인터넷이 안 되거나 4초 넘게 걸리면 보관한 것
  const key = u.origin + u.pathname;
  e.respondWith((async () => {
    const net = fetch(q).then(r => { if (r.ok && !r.redirected) e.waitUntil(put(key, r.clone())); return r; });
    net.catch(() => {});
    const saved = () => caches.match(key);
    try {
      const slow = new Promise(ok => setTimeout(async () => { const r = await saved(); if (r) ok(r); }, 4000));
      return await Promise.race([net, slow]);
    } catch {
      return (await saved()) || (q.mode === "navigate" ? await caches.match("/offline/") : null) || Response.error();
    }
  })());
});
