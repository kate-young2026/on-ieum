// 온-이음 · 가족 앨범북의 방 펼침메뉴 — 방 이름과 영상은 이 저장소에 두지 않음
// 저장소 밖 보관함(Supabase 'onieum-family')의 <열쇠>/album.json에서 읽음. 열쇠는 가족 주소(album.html#family=<열쇠>)로만 전해지고 이 기기에 기억됨
// 영상은 비밀번호와 상관없이 주소를 받은 사람이 볼 수 있음. 기기에 등록한 사진은 다루지 않음(js/album.js)
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

  function roomOf(data, id) { return data.rooms.filter(function (r) { return r.id === id; })[0] || null; }
  // 방을 정하지 않은 사진은 첫 방(가족전체)에 보임
  function photoRoom(data, p) { return p.room && roomOf(data, p.room) ? p.room : data.rooms[0].id; }
  function photosIn(data, photos, id) { return photos.filter(function (p) { return !p.sample && photoRoom(data, p) === id; }); }
  function videosIn(data, id) { return data.videos.filter(function (v) { return v.room === id; }).sort(function (a, b) { return b.date.localeCompare(a.date); }); }
  function clock(sec) { var s = Math.round(sec || 0); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; }

  // 펼침메뉴. 칸(영상·사진)이 있는 방은 한 번 더 펼쳐짐
  function menuHtml(data, photos, cur) {
    var btn = function (room, sec, label, n) {
      var on = cur && cur.room === room && (cur.sec || '') === (sec || '');
      return '<button type="button" data-room="' + esc(room) + '"' + (sec ? ' data-sec="' + esc(sec) + '"' : '') + (on ? ' class="on" aria-current="true"' : '') + '><span>' + esc(label) + '</span><small>' + n + '</small></button>';
    };
    return '<ul>' + data.rooms.map(function (r) {
      var nv = videosIn(data, r.id).length, np = photosIn(data, photos, r.id).length;
      if (!r.sections) return '<li>' + btn(r.id, '', r.name, nv + np) + '</li>';
      return '<li><details data-room-fold="' + esc(r.id) + '"' + (cur && cur.room === r.id ? ' open' : '') + '><summary><span>' + esc(r.name) + '</span><small>' + (nv + np) + '</small></summary><ul>' +
        r.sections.map(function (s) { return '<li>' + btn(r.id, s.id, s.name, s.id === 'video' ? nv : np) + '</li>'; }).join('') + '</ul></details></li>';
    }).join('') + '</ul>';
  }

  function videoHtml(v, base) {
    return '<figure class="al-video"><video controls playsinline preload="none" poster="' + esc(base + v.poster) + '" src="' + esc(base + v.src) + '" aria-label="' + esc(v.title) + '"></video>' +
      '<figcaption><b>' + esc(v.title) + '</b><span>' + esc(v.date.replace(/-/g, '.')) + ' · ' + clock(v.seconds) + '</span><button type="button" class="btn-s" data-copy="' + esc(base + v.src) + '">영상 주소 복사</button></figcaption></figure>';
  }

  // 가족 주소 전체나 열쇠만 붙여 넣어도 읽음
  function keyFrom(text) { var m = /(?:^|#family=)([0-9a-f]{32})\s*$/.exec(String(text || '').trim()); return m ? m[1] : ''; }
  function bucket(url) { return url + '/storage/v1/object/public/onieum-family/'; }
  function load(base, key) {
    return fetch(base + key + '/album.json').then(function (r) { if (!r.ok) throw new Error('방 목록 ' + r.status); return r.json(); });
  }

  var API = { keyFrom: keyFrom, bucket: bucket, roomOf: roomOf, photoRoom: photoRoom, photosIn: photosIn, videosIn: videosIn, clock: clock, menuHtml: menuHtml, videoHtml: videoHtml, load: load };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.OnieumAlbumRooms = API;
})(typeof window !== 'undefined' ? window : this);
