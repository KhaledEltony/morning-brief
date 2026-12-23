/* sw.js — Service Worker للبورتال.
   القاعدة: الشبكة الأول دايمًا (network-first) لكل حاجة من نفس الموقع، والكاش بديل وقت انقطاع النت بس.
   السبب: عشان الصفحة والـJSON ما يقدموش أبدًا. رقم النسخة بيتغير مع كل نشر، والنسخ القديمة بتتمسح. */
const VERSION = 'portal-2026-12-23-1';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './otlog.js', './chart.min.js', './fxchart.js', './currency-history.json', './fresh.js', './orders.js'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE).catch(function () {}); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

function key(req) {
  var u = new URL(req.url);
  return u.origin + u.pathname; /* نشيل ?t=... بتاعة كسر الكاش عشان الكاش ما يتضخمش */
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin) return; /* الطلبات الخارجية (IMDb وغيرها) تسيب الشبكة تتصرف */

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(key(req), copy).catch(function () {}); });
      }
      return res;
    }).catch(function () {
      return caches.match(key(req)).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
