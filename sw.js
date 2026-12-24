// 온-이음 서비스 워커 — 휴대폰·PC에 설치한 집을 인터넷 없이도 열기
// 화면(html)·디자인(css)·스크립트(js)·데이터: 늘 새로 받고, 인터넷이 없을 때만 저장본을 보여 준다.
//   (예전 디자인 파일을 계속 쓰면 화면 틀이 깨지므로 — 2026-12-07 거실 깨짐)
// 그림·아이콘·글꼴: 저장본을 먼저 보여 주고 뒤에서 새로 받는다.
var VERSION = 'onieum-v0.6-4';
var CORE = ['./', 'index.html', 'dashboard.html', 'listen.html', 'styles.css', 'css/room.css', 'css/lock.css', 'js/common.js', 'js/store.js', 'js/lock.js', 'js/living.js', 'rooms/living.html', 'data/plan.json', 'manifest.webmanifest', 'assets/icons/icon-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    // 브라우저 HTTP 캐시를 건너뛰고 서버에서 새로 받아 저장
    return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function networkFirst(path, req) { return req.mode === 'navigate' || /\.(html|css|js|json|webmanifest)$/.test(path) || /\/$/.test(path); }
function put(req, r) { if (r && (r.ok || r.type === 'opaque')) { var c = r.clone(); caches.open(VERSION).then(function (ca) { ca.put(req, c); }); } return r; }
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  var same = url.origin === self.location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return; // 다른 사이트(뉴스 원문·음성 파일·Supabase 등)는 건드리지 않음
  if (/\.mp4$/.test(url.pathname)) return; // 영상은 크고 나눠 받기(Range)라 저장하지 않음
  if (same && networkFirst(url.pathname, req)) {
    e.respondWith((req.mode === 'navigate' ? fetch(req) : fetch(req, { cache: 'no-cache' })).then(function (r) { return put(req, r); }).catch(function () {
      // 인터넷이 없을 때: 같은 파일의 저장본(버전 표시 ?v= 는 무시)
      return caches.match(req, { ignoreSearch: true });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (r) { return put(req, r); }).catch(function () { return hit; });
    return hit || net;
  }));
});
