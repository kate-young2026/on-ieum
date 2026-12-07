// 온-이음 · 방 잠금 — 비밀번호를 맞혀야 방 화면이 보입니다 (서재 포트폴리오 등)
// 화면을 가리는 장치일 뿐 공개 저장소의 파일을 지키지는 않아요. 비밀번호는 글자 그대로 적지 않고 해시만 둡니다.
(function (root) {
  'use strict';

  // SHA-256 (http 주소에서도 동작하도록 직접 계산 — js/album.js와 같은 방식)
  function sha256(str) {
    var K = [], H = [], i, j, isP = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
    var frac = function (x) { return ((x - Math.floor(x)) * 4294967296) | 0; };
    for (i = 2, j = 0; j < 64; i++) if (isP(i)) { if (j < 8) H[j] = frac(Math.pow(i, 1 / 2)); K[j++] = frac(Math.pow(i, 1 / 3)); }
    var bytes = unescape(encodeURIComponent(str)), l = bytes.length, words = [];
    for (i = 0; i < l; i++) words[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    words[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    words[((l + 8) >> 6) * 16 + 15] = l * 8;
    var rot = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (i = 0; i < words.length; i += 16) {
      var w = [], a = H.slice(0);
      for (j = 0; j < 16; j++) w[j] = words[i + j] | 0;
      for (j = 0; j < 64; j++) {
        if (j >= 16) { var w15 = w[j - 15], w2 = w[j - 2]; w[j] = (w[j - 16] + (rot(w15, 7) ^ rot(w15, 18) ^ (w15 >>> 3)) + w[j - 7] + (rot(w2, 17) ^ rot(w2, 19) ^ (w2 >>> 10))) | 0; }
        var e = a[4], t1 = (a[7] + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & a[5]) ^ (~e & a[6])) + K[j] + (w[j] | 0)) | 0;
        var b0 = a[0], t2 = ((rot(b0, 2) ^ rot(b0, 13) ^ rot(b0, 22)) + ((b0 & a[1]) ^ (b0 & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0].concat(a.slice(0, 7)); a[4] = (a[4] + t1) | 0;
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    return H.map(function (h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }).join('');
  }

  // 방마다 소금(salt)과 해시. 지금 비밀번호는 모두 가족 앨범과 같은 네 자리예요(서재 포트폴리오 · 가족 시간표).
  var ROOMS = {
    portfolio: { salt: 'onieum-portfolio:', hash: '588f93ce28b8df42a59afc64b231c2b546b9db2672b4d392f257b8602e6776ed' },
    timetable: { salt: 'onieum-family:', hash: 'd975deb50a4e56d546c79696f131cb68466a237ead7f26bc448fa64a77130b1e' }
  };
  function pinHash(room, pin) { return sha256(ROOMS[room].salt + String(pin)); }
  function check(room, pin) { return !!ROOMS[room] && pinHash(room, pin) === ROOMS[room].hash; }

  var API = { sha256: sha256, pinHash: pinHash, check: check, ROOMS: ROOMS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnieumLock = API;
  if (!root.document) return;

  // ---------- 브라우저: <section data-lock="방이름" data-lock-app="앱 id"> ----------
  function sstore(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function setup(gate) {
    var room = gate.getAttribute('data-lock'), app = document.getElementById(gate.getAttribute('data-lock-app'));
    if (!ROOMS[room] || !app) return;
    var KEY = 'onieum-lock-' + room, hash = ROOMS[room].hash;
    var form = gate.querySelector('form'), pin = gate.querySelector('input'), err = gate.querySelector('.lk-err');
    var dots = Array.prototype.slice.call(gate.querySelectorAll('.lk-pin i'));
    function open() {
      sstore(KEY, hash); gate.hidden = true; app.hidden = false; pin.value = '';
      document.documentElement.classList.remove('lk-locked');
      try { root.dispatchEvent(new Event('onieum:unlock')); } catch (e) {}
    }
    if (sstore(KEY) === hash) { open(); return; }
    document.documentElement.classList.add('lk-locked');
    gate.hidden = false; app.hidden = true;
    pin.addEventListener('input', function () {
      dots.forEach(function (d, i) { d.classList.toggle('on', i < pin.value.length); });
      err.textContent = '';
      if (pin.value.length === 4 && check(room, pin.value)) open();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (check(room, pin.value)) return open();
      err.textContent = '비밀번호가 맞지 않아요.';
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); pin.select();
    });
    setTimeout(function () { pin.focus(); }, 50);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-lock]'), setup);
  // 잠그기 버튼: data-lock-close="방이름"
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lock-close]');
    if (!b) return;
    e.preventDefault(); sstore('onieum-lock-' + b.getAttribute('data-lock-close'), null); location.reload();
  });
})(typeof window !== 'undefined' ? window : this);
