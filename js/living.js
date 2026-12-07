// 온-이음 · 거실 — 오늘 화면(오늘 카드 · 꼭 할 일 3개 · 아침 브리핑 · 오늘 시간표) · 승인함 · 가족 메모판 · 수납장 · 저장 창구
(function (root) {
  'use strict';
  if (typeof document === 'undefined' || !document.getElementById('livingApp')) return;
  var St = root.OnStore, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 2000); }
  var KEY = 'onieum-living';
  function L() { var v = St.get(KEY, {}); v.memos = v.memos || []; v.picks = v.picks || {}; return v; }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  // ----- 오늘 카드 -----
  function renderToday() {
    var T = St.today();
    $('todayDate').textContent = T.date.replace(/-/g, '. ') + ' (' + DOW[new Date(T.date + 'T12:00:00Z').getUTCDay()] + ')';
    $('cntTodo').textContent = T.counts.todo; $('cntAppr').textContent = T.counts.approvals; $('cntSoon').textContent = T.counts.soon;
    $('ddChip').innerHTML = T.csat ? '2028 수능 <b>D-' + T.csat.left + '</b>' + (T.next && T.next !== T.csat ? ' · ' + esc(T.next.name) + ' D-' + T.next.left : '') : '';
    $('focusChip').textContent = '오늘 집중 ' + T.focus + '번';
    // 꼭 할 일 3개
    var picks = T.picks;
    $('picks').innerHTML = [0, 1, 2].map(function (i) {
      var p = picks[i];
      return '<li>' + (p ? '<label class="pk"><input type="checkbox" data-pick="' + i + '"' + (p.ok ? ' checked' : '') + '><span' + (p.ok ? ' class="ok"' : '') + '>' + esc(p.text) + '</span></label><button class="btn-s" data-unpick="' + i + '" aria-label="빼기">×</button>' : '<span class="muted">' + (i + 1) + '번째 자리 — 아래 후보에서 고르거나 적어요</span>') + '</li>';
    }).join('');
    var taken = picks.map(function (p) { return p.text; });
    $('cands').innerHTML = T.todo.filter(function (x) { return taken.indexOf(x.text) < 0; }).slice(0, 8).map(function (x) {
      return '<button class="chip-s ' + (x.src === 'board' ? 'lock' : 'ember') + '" data-cand="' + esc(x.text) + '">+ ' + esc(x.text) + (x.month ? ' <small>' + esc(x.month) + '</small>' : '') + '</button>';
    }).join('') || '<span class="note-s">후보가 없어요. 캠핑 데크의 "못 한 일"과 평가실 "달마다 할 일"이 여기 모여요.</span>';
    // 승인함
    $('approvals').innerHTML = T.approvals.map(function (a) {
      return '<li><span class="sp"><span class="chip-s ' + (a.kind === 'work' ? 'oak' : 'lock') + '">' + esc(a.what) + '</span> ' + esc(a.title) + '</span><a class="btn-s" href="' + esc(a.page.replace('rooms/', '')) + '">보기</a><button class="btn-s pri" data-appr="' + a.kind + '|' + a.idx + '">승인</button></li>';
    }).join('') || '<li class="note-s">승인할 것이 없어요. 평가 문항 [초안]과 공개 후보 작품이 여기 모여요.</li>';
    // 메모판
    $('memos').innerHTML = T.memos.map(function (m, i) { return '<li><span class="who">' + esc(m.who || '가족') + '</span><span class="sp">' + esc(m.text) + ' <small class="muted">' + esc((m.at || '').slice(5, 16).replace('T', ' ')) + '</small></span><button class="btn-s" data-mdel="' + i + '" aria-label="지우기">×</button></li>'; }).join('') || '<li class="note-s">가족이 남긴 오늘의 한 줄이 여기 붙어요. (이 기기에만 저장)</li>';
    renderStorage();
  }
  function setPicks(fn) { var l = L(), t = St.kst(); l.picks[t] = fn(l.picks[t] || []).slice(0, 3); St.set(KEY, l); renderToday(); }
  $('cands').addEventListener('click', function (e) { var b = e.target.closest('[data-cand]'); if (!b) return; var t = b.dataset.cand; setPicks(function (p) { if (p.length >= 3) { toast('세 개까지만 골라요. 하나를 빼고 고르세요'); return p; } return p.concat([{ text: t, ok: false }]); }); });
  $('pickForm').addEventListener('submit', function (e) { e.preventDefault(); var v = $('pickIn').value.trim(); if (!v) return; $('pickIn').value = ''; setPicks(function (p) { if (p.length >= 3) { toast('세 개까지만 골라요'); return p; } return p.concat([{ text: v, ok: false }]); }); });
  $('picks').addEventListener('change', function (e) { var c = e.target.closest('[data-pick]'); if (c) setPicks(function (p) { p[+c.dataset.pick].ok = c.checked; return p; }); });
  $('picks').addEventListener('click', function (e) { var b = e.target.closest('[data-unpick]'); if (b) setPicks(function (p) { p.splice(+b.dataset.unpick, 1); return p; }); });
  $('approvals').addEventListener('click', function (e) {
    var b = e.target.closest('[data-appr]'); if (!b) return; var p = b.dataset.appr.split('|'), i = +p[1];
    if (p[0] === 'essay') { var a = St.get('onieum-assess', {}); var d = a.drafts && a.drafts[i]; if (!d) return; d.draft = false; d.html = String(d.html || '').replace(/<span class="draft-tag">\[초안\]<\/span>/g, ''); if (d.e) d.e.draft = false; St.set('onieum-assess', a); toast('문항을 확정했어요'); }
    if (p[0] === 'work') { if (!window.confirm('이 작품을 공개해도 된다고 승인할까요? 실제 게시는 서재에서 파일을 만든 뒤 직접 해요.')) return; var lb = St.get('onieum-library', {}); if (!lb.works || !lb.works[i]) return; lb.works[i].approved = St.kst(); St.set('onieum-library', lb); toast('공개를 승인했어요'); }
    renderToday();
  });
  $('memoForm').addEventListener('submit', function (e) {
    e.preventDefault(); var v = $('memoIn').value.trim(); if (!v) return; var l = L();
    l.memos.unshift({ who: $('memoWho').value.trim() || '가족', text: v, at: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 16) }); l.memos = l.memos.slice(0, 50); St.set(KEY, l); $('memoIn').value = ''; renderToday();
  });
  $('memos').addEventListener('click', function (e) { var b = e.target.closest('[data-mdel]'); if (!b) return; var l = L(); l.memos.splice(+b.dataset.mdel, 1); St.set(KEY, l); renderToday(); });

  // ----- 아침 브리핑 -----
  fetch('../data/news/today.json').then(function (r) { return r.json(); }).then(function (n) {
    var items = (n.items || []).slice(0, 3);
    $('brief').innerHTML = '<p class="note-s" style="margin:0 0 6px">' + esc(n.headline || '') + '</p><ol class="brief">' + items.map(function (x) { var u = /^https?:\/\//.test(x.link || '') ? x.link : ''; return '<li>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a>' : esc(x.title)) + '<small class="muted"> · ' + esc(x.source || '') + '</small></li>'; }).join('') + '</ol>';
  }).catch(function () { $('brief').innerHTML = '<p class="note-s">오늘 뉴스를 불러오지 못했어요.</p>'; });

  // ----- 오늘 시간표 (시간표가 이 창에서 열려 있을 때만) -----
  (function () {
    var lk = root.OnieumLock, open = false;
    try { open = lk && sessionStorage.getItem('onieum-lock-timetable') === lk.ROOMS.timetable.hash; } catch (e) {}
    if (!open) { $('ttToday').innerHTML = '<p class="note-s">가족 시간표는 잠겨 있어요. <a href="timetable.html">시간표에서 비밀번호로 열면</a> 이 창을 닫을 때까지 여기에도 오늘 일정이 보여요.</p>'; return; }
    var dw = DOW[new Date(St.kst() + 'T12:00:00Z').getUTCDay()], tt = St.get('onieum-timetable', {}), tables = (tt.tables || []);
    if (['월', '화', '수', '목', '금'].indexOf(dw) < 0) dw = null;
    $('ttToday').innerHTML = tables.map(function (t) {
      var es = (t.entries || []).filter(function (e) { return dw ? e.day === dw : e.day === t.weekend || /토|일/.test(e.day); }).sort(function (a, b) { return a.row - b.row; });
      return '<div class="tt-day"><b>' + esc([t.grade, t.name].filter(Boolean).join(' ')) + '</b>' + (es.length ? es.map(function (e) { return '<span class="chip-s garden">' + esc((t.rows[e.row] || {}).label || '') + ' ' + esc(e.title) + '</span>'; }).join('') : ' <span class="muted note-s">오늘 일정 없음</span>') + '</div>';
    }).join('') || '<p class="note-s">시간표가 아직 없어요.</p>';
  })();

  // ----- 수납장 -----
  var DRAWERS = [
    { id: 'news', name: '뉴스', c: 'ember', rooms: [['../index.html#news', '뉴스 라운지'], ['../listen.html', '음성으로 듣기']] },
    { id: 'edu', name: '교육', c: 'pool', rooms: [['classroom.html', '교실'], ['assess.html', '평가실'], ['escape.html', '방탈출'], ['locker.html', '수능 사물함']] },
    { id: 'work', name: '업무', c: 'lock', rooms: [['coding.html', '코딩방'], ['writing.html', '글방'], ['attic.html#pool', '집중 타이머']] },
    { id: 'study', name: '서재', c: 'oak', rooms: [['library.html', '독서 · 여행'], ['portfolio.html', '포트폴리오'], ['attic.html#deck', '저녁 회고']] },
    { id: 'family', name: '가족', c: 'garden', rooms: [['timetable.html', '가족 시간표'], ['album.html', '가족 앨범북'], ['play.html', '관심사 놀이 방'], ['attic.html#yard', '주간 회고']] }
  ];
  $('cabinet').innerHTML = DRAWERS.map(function (d) {
    return '<div class="drawer" data-dr="' + d.id + '" style="--c:var(--' + d.c + ');--cs:var(--' + d.c + '-soft)"><button class="dr-front" aria-expanded="false" aria-controls="dr-' + d.id + '"><i></i>' + d.name + '<small>' + d.rooms.length + '</small></button>' +
      '<div class="dr-in" id="dr-' + d.id + '">' + d.rooms.map(function (r) { return '<a href="' + r[0] + '">' + esc(r[1]) + ' →</a>'; }).join('') + '</div></div>';
  }).join('');
  $('cabinet').addEventListener('click', function (e) {
    var b = e.target.closest('.dr-front'); if (!b) return; var d = b.parentNode, open = !d.classList.contains('open');
    [].forEach.call(this.querySelectorAll('.drawer'), function (x) { x.classList.remove('open'); x.querySelector('.dr-front').setAttribute('aria-expanded', 'false'); });
    if (open) { d.classList.add('open'); b.setAttribute('aria-expanded', 'true'); try { history.replaceState(null, '', '?drawer=' + d.dataset.dr); } catch (er) {} }
  });
  var q = new URLSearchParams(location.search).get('drawer'); if (q) { var dd = document.querySelector('[data-dr="' + q + '"] .dr-front'); if (dd) dd.click(); }

  // ----- 저장 창구 -----
  function kb(n) { return n < 1024 ? n + 'B' : (n / 1024).toFixed(n < 10240 ? 1 : 0) + 'KB'; }
  function renderStorage() {
    var u = St.usage(), tot = u.reduce(function (a, r) { return a + r.bytes; }, 0);
    $('storeInfo').textContent = '이 기기에 ' + u.filter(function (r) { return r.has; }).length + '개 방 기록 · ' + kb(tot);
    $('storeRows').innerHTML = u.filter(function (r) { return r.has; }).map(function (r) { return '<tr><td>' + (r.page ? '<a href="../' + esc(r.page) + '">' + esc(r.name) + '</a>' : esc(r.name)) + (r.family ? ' <span class="chip-s garden">가족</span>' : '') + '</td><td style="text-align:right">' + kb(r.bytes) + '</td></tr>'; }).join('') || '<tr><td class="note-s">아직 저장된 기록이 없어요.</td></tr>';
  }
  function backupFile() {
    var b = St.exportAll({ family: $('bkFamily').checked, device: /Mobi|Android|iPhone/.test(navigator.userAgent) ? '휴대폰' : 'PC' });
    return new File([JSON.stringify(b)], '온이음_백업_' + St.kst() + '.json', { type: 'application/json' });
  }
  $('bkDown').addEventListener('click', function () { var f = backupFile(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); toast('백업 파일을 내려받았어요'); });
  $('bkShare').addEventListener('click', function () {
    var f = backupFile();
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: '온-이음 백업' }).catch(function () {});
    else toast('이 브라우저는 파일 보내기를 못 해요. 내려받은 파일을 카톡·메일로 옮겨 주세요');
  });
  $('bkFile').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var rd = new FileReader(), mode = $('bkMode').value;
    rd.onload = function () {
      try { var b = JSON.parse(rd.result); if (mode === 'replace' && !window.confirm('파일에 든 방 기록으로 이 기기의 기록을 덮어써요. 계속할까요?')) return; var r = St.importAll(b, mode); toast(r.done.length + '개 방을 복원했어요' + (r.skipped.length ? ' · ' + r.skipped.length + '개 건너뜀' : '')); renderToday(); }
      catch (e) { toast(e.message || '백업 파일을 읽지 못했어요'); }
    };
    rd.readAsText(f); this.value = '';
  });

  // ----- 휴대폰에 설치 -----
  var deferred = null;
  root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', function () { if (!deferred) return; deferred.prompt(); deferred.userChoice.then(function () { deferred = null; $('installBtn').hidden = true; }); });
  var standalone = root.matchMedia && root.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('installNote').innerHTML = standalone ? '<span class="chip-s garden">앱으로 열려 있어요</span>' : /iPhone|iPad/.test(navigator.userAgent) ? '아이폰: Safari 아래쪽 <b>공유</b> → <b>홈 화면에 추가</b>' : '안드로이드 Chrome: 오른쪽 위 <b>⋮</b> → <b>홈 화면에 추가</b>(또는 위 버튼)';

  // ----- PC ↔ 휴대폰 동기화 (js/sync.js) -----
  (function () {
    var Sy = root.OnSync; if (!Sy || !Sy.config) return;
    var LBL = { off: ['꺼짐', ''], 'signed-out': ['로그인 필요', 'ember'], on: ['켜짐', 'garden'], syncing: ['맞추는 중', 'pool'], error: ['문제 있음', 'ember'] };
    function show(st) {
      var c = Sy.config(), l = LBL[st.status] || LBL.off;
      $('syncChip').textContent = l[0]; $('syncChip').className = 'chip-s ' + l[1];
      $('syncSetup').hidden = !!(c.url && c.anonKey); $('syncLogin').hidden = st.status !== 'signed-out'; $('syncOn').hidden = ['on', 'syncing'].indexOf(st.status) < 0;
      $('syncStatus').textContent = st.status === 'off' ? '아직 Supabase에 연결하지 않았어요. 지금은 백업 파일로 옮겨요.' :
        (st.email ? st.email + ' · ' + Sy.device + ' · ' : '') + (st.last ? '마지막 맞춤 ' + st.last.slice(5, 16).replace('T', ' ') + ' · ' : '') + (st.msg || '');
      $('sbFamily').checked = Sy.settings().family;
    }
    root.addEventListener('onieum:sync', function (e) { show(e.detail); });
    root.addEventListener('onieum:pulled', function () { renderToday(); });
    $('sbSave').addEventListener('click', function () {
      try { Sy.setConfig($('sbUrl').value.trim(), $('sbKey').value.trim()).then(function () { toast('연결 정보를 이 기기에 저장했어요'); show(Sy.state()); }); }
      catch (e) { toast(e.message); }
    });
    $('syncLogin').addEventListener('submit', function (e) {
      e.preventDefault(); Sy.signIn($('sbEmail').value.trim()).then(function () { toast('메일로 로그인 링크를 보냈어요'); }, function (er) { toast((er && er.message) || '보내지 못했어요'); });
    });
    $('sbNow').addEventListener('click', function () { Sy.syncNow().then(function () { renderToday(); }); });
    $('sbOut').addEventListener('click', function () { Sy.signOut(); });
    $('sbFamily').addEventListener('change', function () { Sy.setFamily(this.checked); Sy.syncNow(); });
    show(Sy.state());
  })();

  renderToday();
})(typeof window !== 'undefined' ? window : this);
