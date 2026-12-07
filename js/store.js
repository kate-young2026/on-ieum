// 온-이음 · 저장 창구 — 모든 방의 기록(localStorage)을 한곳에서 보고, 한 파일로 백업·복원·다른 기기로 옮긴다.
// 서버로 보내지 않는다. 가족 앨범 사진(IndexedDB)과 잠금 정보는 백업에 넣지 않는다.
(function (root) {
  'use strict';
  // 방 이름 · 저장 열쇠 · 가족 기록 여부
  var ROOMS = [
    { key: 'onieum-attic', name: '다락 · 회고', page: 'rooms/attic.html' },
    { key: 'onieum-living', name: '거실 · 메모판', page: 'rooms/living.html', family: true },
    { key: 'onieum-assess', name: '평가실', page: 'rooms/assess.html' },
    { key: 'onieum-writing', name: '글방', page: 'rooms/writing.html' },
    { key: 'onieum-library', name: '서재 · 독서·여행', page: 'rooms/library.html' },
    { key: 'onieum-timetable', name: '가족 시간표', page: 'rooms/timetable.html', family: true },
    { key: 'onieum-play', name: '관심사 놀이 방', page: 'rooms/play.html', family: true },
    { key: 'onieum-coding', name: '코딩방', page: 'rooms/coding.html' },
    { key: 'onieum-escape', name: '방탈출', page: 'rooms/escape.html' },
    { key: 'onieum-locker', name: '수능 사물함', page: 'rooms/locker.html' },
    { key: 'onieum-portfolio', name: '포트폴리오', page: 'rooms/portfolio.html' },
    { key: 'onieum-portfolio-hidden', name: '포트폴리오 숨김', page: 'rooms/portfolio.html' },
    { key: 'onieum-theme', name: '낮/밤', page: '' },
    { key: 'onieum-voice', name: '뉴스 목소리', page: 'listen.html' }
  ];
  var NEVER = /^onieum-(album|lock)/; // 사진·비밀번호 관련은 옮기지 않음

  function mem() { var m = {}; return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; }, key: function (i) { return Object.keys(m)[i]; }, get length() { return Object.keys(m).length; } }; }
  function ls() { try { return root.localStorage || mem(); } catch (e) { return mem(); } }
  function get(k, def, st) { try { var v = (st || ls()).getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  function set(k, v, st) { try { (st || ls()).setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function raw(k, st) { try { return (st || ls()).getItem(k); } catch (e) { return null; } }

  function usage(st) {
    st = st || ls();
    return ROOMS.map(function (r) { var v = raw(r.key, st); return { key: r.key, name: r.name, page: r.page, family: !!r.family, bytes: v ? v.length * 2 : 0, has: v != null }; });
  }
  // 백업 파일 만들기: o.family=false면 가족 기록(시간표·메모판·놀이) 빼기
  function exportAll(o, st) {
    o = o || {}; st = st || ls(); var data = {};
    ROOMS.forEach(function (r) { if (r.family && o.family === false) return; var v = raw(r.key, st); if (v != null) data[r.key] = v; });
    return { app: 'onieum', kind: 'backup', v: 1, at: o.at || new Date().toISOString(), device: o.device || '', data: data };
  }
  // 복원: mode 'replace'(파일 내용으로 덮어쓰기) · 'missing'(없는 방만 채우기)
  function importAll(b, mode, st) {
    st = st || ls(); if (!b || b.app !== 'onieum' || b.kind !== 'backup' || !b.data) throw new Error('온-이음 백업 파일이 아니에요');
    var known = {}; ROOMS.forEach(function (r) { known[r.key] = 1; });
    var done = [], skipped = [];
    Object.keys(b.data).forEach(function (k) {
      if (!known[k] || NEVER.test(k)) { skipped.push(k); return; }
      if (mode === 'missing' && raw(k, st) != null) { skipped.push(k); return; }
      var v = b.data[k]; if (typeof v !== 'string') v = JSON.stringify(v);
      try { if (k !== 'onieum-theme' && k !== 'onieum-voice') JSON.parse(v); st.setItem(k, v); done.push(k); } catch (e) { skipped.push(k); }
    });
    return { done: done, skipped: skipped };
  }

  // ---------- 오늘 화면에 모을 것 ----------
  function kst(d) { return new Date((d || new Date()).getTime() + 9 * 36e5).toISOString().slice(0, 10); }
  function dayNum(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; }
  function today(now, st) {
    st = st || ls(); var t = kst(now), month = t.slice(0, 4) + '.' + t.slice(5, 7);
    var attic = get('onieum-attic', {}, st), day = (attic.days || {})[t] || {};
    var assess = get('onieum-assess', {}, st), lib = get('onieum-library', {}, st), living = get('onieum-living', {}, st);
    var todo = (day.todo || []).map(function (x, i) { return { src: 'attic', idx: i, text: x }; })
      .concat((assess.todo || []).map(function (x, i) { return { src: 'board', idx: i, text: x.t, month: x.m, ok: x.ok }; }).filter(function (x) { return !x.ok && x.month <= month; }));
    var approvals = (assess.drafts || []).map(function (d, i) { return { kind: 'essay', idx: i, title: d.title, what: '평가 문항 [초안] 확정', page: 'rooms/assess.html' }; }).filter(function (x, i) { return assess.drafts[i].draft; })
      .concat((lib.works || []).map(function (w, i) { return { kind: 'work', idx: i, title: w.title, what: '작품 공개 승인', page: 'rooms/library.html#works', ok: w.approved }; }).filter(function (x, i) { return lib.works[i].pub && !lib.works[i].approved; }));
    // 다가오는 일정: 작전 보드(사용자가 고친 날짜 우선)
    var ms = [['m3', '3월 전국연합학력평가', '2027-03-25'], ['m6', '6월 모의평가', '2027-06-03'], ['m9', '9월 모의평가', '2027-09-02'], ['csat', '2028학년도 수능', '2027-11-18']]
      .map(function (m) { var d = (assess.dates || {})[m[0]] || m[2]; return { name: m[1], date: d, left: Math.round(dayNum(d) - dayNum(t)) }; })
      .filter(function (m) { return m.left >= 0; });
    var soon = ms.filter(function (m) { return m.left <= 30; });
    return {
      date: t, todo: todo, approvals: approvals, next: ms[0] || null, csat: ms.filter(function (m) { return m.name === '2028학년도 수능'; })[0] || null,
      counts: { todo: todo.length, approvals: approvals.length, soon: soon.length },
      focus: day.focus || 0, diary: day.diary || '', memos: (living.memos || []).slice(0, 20), picks: (living.picks || {})[t] || []
    };
  }

  var API = { ROOMS: ROOMS, get: get, set: set, usage: usage, exportAll: exportAll, importAll: importAll, today: today, kst: kst, mem: mem };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.OnStore = API;
})(typeof window !== 'undefined' ? window : this);
