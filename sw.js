// الأبلكيشن بيفتح من غير نت: الملفات الأساسية بتتخزن على الموبايل.
// VER بيتغير مع كل نسخة جديدة، فالموبايل يعرف إن فيه تحديث ويسأل «دوس هنا».
const VER = '2026-12-07.0803';
const CORE = 'core-' + VER, IMG = 'img-v1', FONT = 'font-v1';
const FILES = ['./', 'index.html', 'items.json', 'zxing.min.js', 'logo.png', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  // cache:'reload' عشان مايخدش نسخة قديمة من كاش المتصفح
  e.waitUntil(caches.open(CORE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('core-') && k !== CORE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  // صور الأصناف كلها تتخزن مرة واحدة في الخلفية، عشان تبان من غير نت
  if (e.data && e.data.imgs) fillImgs(e.data.imgs);
});
async function fillImgs(list) {
  const c = await caches.open(IMG);
  for (const u of list) {
    try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } catch (x) { return; }
  }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // الشيت (Google Apps Script) مابيتخزنش أبداً
  if (u.hostname.endsWith('script.google.com') || u.hostname.endsWith('googleusercontent.com')) return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT).then(c => c.match(r).then(m => m || fetch(r).then(n => { c.put(r, n.clone()); return n; }))));
    return;
  }
  if (u.origin !== location.origin) return;
  if (u.pathname.includes('/img/')) {
    e.respondWith(caches.open(IMG).then(c => c.match(r).then(m => m || fetch(r).then(n => { if (n.ok) c.put(r, n.clone()); return n; }))));
    return;
  }
  // items.json: من النت لو موجود، ولو مفيش نت من المتخزن
  if (u.pathname.endsWith('items.json')) {
    e.respondWith(fetch(r).then(n => { if (n.ok) caches.open(CORE).then(c => c.put('items.json', n.clone())); return n; })
      .catch(() => caches.match('items.json')));
    return;
  }
  // الصفحة نفسها والملفات الأساسية: من المتخزن على طول (بتفتح فوراً حتى من غير نت)
  if (r.mode === 'navigate') { e.respondWith(caches.match('index.html').then(m => m || fetch(r))); return; }
  e.respondWith(caches.match(r, {ignoreSearch: true}).then(m => m || fetch(r)));
});
