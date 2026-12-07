// 온-이음 · 휴대폰·PC에 설치(PWA) — 서비스 워커 등록(https 또는 localhost에서만)
(function () {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
  var s = document.currentScript, sw = new URL('../sw.js', s ? s.src : location.href);
  window.addEventListener('load', function () { navigator.serviceWorker.register(sw.href, { scope: new URL('./', sw.href).pathname }).catch(function () {}); });
})();
