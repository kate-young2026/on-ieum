// 온-이음 서비스 워커 — 휴대폰·PC에 설치한 집을 인터넷 없이도 열기
// 화면 파일: 저장해 둔 것을 먼저 보여 주고 뒤에서 새로 받음 · 뉴스·계획 데이터: 새로 받고, 안 되면 저장본
var VERSION = 'onieum-v0.6-2';
var CORE = ['./', 'index.html', 'dashboard.html', 'listen.html', 'styles.css', 'css/room.css', 'css/lock.css', 'js/common.js', 'js/store.js', 'js/lock.js', 'js/living.js', 'rooms/living.html', 'data/plan.json', 'manifest.webmanifest', 'assets/icons/icon-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function fresh(path) { return /\/data\/(news\/|plan\.json)/.test(path); }
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  var same = url.origin === self.location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return; // 다른 사이트(뉴스 원문·음성 파일 등)는 건드리지 않음
  if (same && fresh(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(VERSION).then(function (ca) { ca.put(req, c); }); return r; }).catch(function () { return caches.match(req); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: same && req.mode === 'navigate' }).then(function (hit) {
    var net = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) { var c = r.clone(); caches.open(VERSION).then(function (ca) { ca.put(req, c); }); } return r; }).catch(function () { return hit; });
    return hit || net;
  }));
});
