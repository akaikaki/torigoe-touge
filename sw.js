// 電波のない所でも遊べるように、ひとそろいを端末に取っておく。つながる所では、いつも新しい方を開く
const NAME = 'torigoe-touge';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-mask.png'];
const WAIT = 4000; // 電波が弱くて、これだけ待っても届かないときは、取っておいた方を開く

addEventListener('install', (e) => {
  skipWaiting();
  e.waitUntil(caches.open(NAME).then((box) => box.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))));
});
addEventListener('activate', (e) => e.waitUntil(clients.claim()));

addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request;
  if (method !== 'GET' || !url.startsWith(registration.scope)) return;
  const file = mode === 'navigate' ? registration.scope : url;
  const box = caches.open(NAME);
  const kept = box.then((b) => b.match(file));
  const fresh = fetch(file, { cache: 'no-cache' }) // 前と同じなら、中身は送られてこない
    .then(async (res) => {
      if (!res.ok) return (await kept) ?? res;
      await (await box).put(file, res.clone()).catch(() => {});
      return res;
    })
    .catch(async () => (await kept) ?? Response.error());
  const late = new Promise((r) => setTimeout(r, WAIT)).then(async () => (await kept) ?? fresh);
  e.waitUntil(fresh);
  e.respondWith(Promise.race([fresh, late]));
});
