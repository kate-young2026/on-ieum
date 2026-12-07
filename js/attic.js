// 온-이음 · 다락과 앞마당 — 루프탑 수영장(집중 타이머) · 캠핑 데크(저녁 회고) · 앞마당(주간 회고)
// 숫자는 코드가 계산하고, 기록은 이 기기(localStorage)에만 남는다.
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function kst(d) { return new Date((d || new Date()).getTime() + 9 * 36e5).toISOString().slice(0, 10); }
  function addDays(day, n) { var t = new Date(day + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  // 그 날이 든 주의 월요일
  function weekStart(day) { var t = new Date(day + 'T00:00:00Z'), w = (t.getUTCDay() + 6) % 7; return addDays(day, -w); }
  function fmtClock(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60), s = sec % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  // days: { 'YYYY-MM-DD': { focus: n, minutes: n, done: [..], todo: [..], diary: '' } }
  function weekSummary(days, start) {
    var out = { start: start, end: addDays(start, 6), focus: 0, minutes: 0, done: 0, carried: 0, diaries: [], best: null };
    for (var i = 0; i < 7; i++) {
      var d = addDays(start, i), r = days[d]; if (!r) continue;
      out.focus += r.focus || 0; out.minutes += r.minutes || 0; out.done += (r.done || []).length; out.carried += (r.todo || []).length;
      if (r.diary) out.diaries.push({ day: d, text: r.diary });
      if (!out.best || (r.focus || 0) > out.best.focus) out.best = { day: d, focus: r.focus || 0 };
    }
    return out;
  }
  // 못 한 일을 내일로: 오늘 todo → 내일 todo(중복 없이)
  function carryOver(days, day) {
    var t = days[day] || {}, n = addDays(day, 1), nx = days[n] = days[n] || {};
    nx.todo = (nx.todo || []).concat((t.todo || []).filter(function (x) { return (nx.todo || []).indexOf(x) < 0; }));
    var moved = (t.todo || []).length; t.todo = []; days[day] = t; return moved;
  }

  var API = { kst: kst, addDays: addDays, weekStart: weekStart, fmtClock: fmtClock, weekSummary: weekSummary, carryOver: carryOver };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnAttic = API;
  if (typeof document === 'undefined' || !document.getElementById('atticApp')) return;

  // ================= 화면 =================
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'onieum-attic';
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  S.days = S.days || {}; S.weeks = S.weeks || {}; S.one = S.one || ''; S.len = S.len || 25; S.rest = S.rest || 5;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 1800); }
  function D() { var k = kst(); S.days[k] = S.days[k] || {}; return S.days[k]; }

  // ----- 집중 타이머 -----
  var timer = null, endAt = 0, mode = 'focus', remain = S.len * 60;
  function draw() {
    $('clock').textContent = fmtClock(remain); $('mode').textContent = mode === 'focus' ? '집중' : '쉼';
    $('ring').style.setProperty('--p', (1 - remain / ((mode === 'focus' ? S.len : S.rest) * 60)) * 100);
    $('startBtn').textContent = timer ? '잠깐 멈춤' : (remain < (mode === 'focus' ? S.len : S.rest) * 60 ? '이어서' : '시작');
    var d = D(); $('focusToday').textContent = '오늘 집중 ' + (d.focus || 0) + '번 · ' + (d.minutes || 0) + '분';
    document.title = (timer ? fmtClock(remain) + ' ' : '') + '다락 · 온-이음';
  }
  function tick() {
    remain = Math.round((endAt - Date.now()) / 1000);
    if (remain <= 0) {
      clearInterval(timer); timer = null;
      if (mode === 'focus') { var d = D(); d.focus = (d.focus || 0) + 1; d.minutes = (d.minutes || 0) + S.len; save(); mode = 'rest'; remain = S.rest * 60; chime(); toast('수고했어요. ' + S.rest + '분 쉬어요'); }
      else { mode = 'focus'; remain = S.len * 60; chime(); toast('다시 물에 들어갈 시간이에요'); }
    }
    draw();
  }
  function chime() { try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.2, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + 1.2); o.start(); o.stop(a.currentTime + 1.2); } catch (e) {} }
  $('startBtn').addEventListener('click', function () { if (timer) { clearInterval(timer); timer = null; } else { endAt = Date.now() + remain * 1000; timer = setInterval(tick, 250); } draw(); });
  $('resetBtn').addEventListener('click', function () { clearInterval(timer); timer = null; mode = 'focus'; remain = S.len * 60; draw(); });
  $('lenSel').value = S.len; $('restSel').value = S.rest;
  $('lenSel').addEventListener('change', function () { S.len = +this.value; save(); if (!timer && mode === 'focus') remain = S.len * 60; draw(); });
  $('restSel').addEventListener('change', function () { S.rest = +this.value; save(); if (!timer && mode === 'rest') remain = S.rest * 60; draw(); });
  $('oneThing').value = S.one; $('oneThing').addEventListener('input', function () { S.one = this.value; save(); });

  // ----- 저녁 회고 -----
  function renderDay() {
    var d = D();
    $('doneList').innerHTML = (d.done || []).map(function (x, i) { return '<li><span class="sp">✓ ' + esc(x) + '</span><button class="btn-s" data-ddel="' + i + '" aria-label="지우기">×</button></li>'; }).join('') || '<li class="note-s">오늘 마친 일을 적어 보세요.</li>';
    $('todoList').innerHTML = (d.todo || []).map(function (x, i) { return '<li><span class="sp">○ ' + esc(x) + '</span><button class="btn-s" data-tdone="' + i + '">했어요</button><button class="btn-s" data-tdel="' + i + '" aria-label="지우기">×</button></li>'; }).join('') || '<li class="note-s">남은 일이 없어요.</li>';
    $('diary').value = d.diary || '';
    $('dayStat').innerHTML = '<span class="chip-s garden">완료 ' + (d.done || []).length + '</span><span class="chip-s ember">남은 일 ' + (d.todo || []).length + '</span><span class="chip-s pool">집중 ' + (d.focus || 0) + '번</span>';
    draw();
  }
  function addTo(listKey, input) { var v = $(input).value.trim(); if (!v) return; var d = D(); d[listKey] = (d[listKey] || []).concat([v]); $(input).value = ''; save(); renderDay(); }
  $('doneForm').addEventListener('submit', function (e) { e.preventDefault(); addTo('done', 'doneIn'); });
  $('todoForm').addEventListener('submit', function (e) { e.preventDefault(); addTo('todo', 'todoIn'); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ddel],[data-tdel],[data-tdone]'); if (!t) return; var d = D();
    if (t.dataset.ddel != null) d.done.splice(+t.dataset.ddel, 1);
    if (t.dataset.tdel != null) d.todo.splice(+t.dataset.tdel, 1);
    if (t.dataset.tdone != null) { d.done = (d.done || []).concat(d.todo.splice(+t.dataset.tdone, 1)); }
    save(); renderDay();
  });
  $('carryBtn').addEventListener('click', function () { var n = carryOver(S.days, kst()); save(); renderDay(); toast(n ? n + '개를 내일로 옮겼어요' : '옮길 일이 없어요'); });
  $('diary').addEventListener('input', function () { D().diary = this.value; save(); });

  // ----- 주간 회고 -----
  var wk = weekStart(kst());
  function renderWeek() {
    var s = weekSummary(S.days, wk), w = S.weeks[wk] || {};
    $('wkRange').textContent = s.start + ' ~ ' + s.end;
    $('wkStats').innerHTML = '<div class="kpi-mini"><b>' + s.focus + '</b><span>집중(번)</span></div><div class="kpi-mini"><b>' + Math.round(s.minutes / 6) / 10 + '</b><span>집중(시간)</span></div><div class="kpi-mini"><b>' + s.done + '</b><span>마친 일</span></div><div class="kpi-mini"><b>' + s.diaries.length + '</b><span>한 줄 일기</span></div>';
    $('wkDiaries').innerHTML = s.diaries.map(function (x) { return '<li><small class="muted">' + esc(x.day.slice(5)) + '</small> ' + esc(x.text) + '</li>'; }).join('') || '<li class="note-s">이번 주 한 줄 일기가 아직 없어요(캠핑 데크에서 적어요).</li>';
    $('wkGood').value = w.good || ''; $('wkBad').value = w.bad || ''; $('wkNext').value = w.next || '';
  }
  ['wkGood', 'wkBad', 'wkNext'].forEach(function (id) { $(id).addEventListener('input', function () { var w = S.weeks[wk] = S.weeks[wk] || {}; w[{ wkGood: 'good', wkBad: 'bad', wkNext: 'next' }[id]] = this.value; save(); }); });
  $('wkPrev').addEventListener('click', function () { wk = addDays(wk, -7); renderWeek(); });
  $('wkNextBtn').addEventListener('click', function () { wk = addDays(wk, 7); renderWeek(); });
  $('wkExport').addEventListener('click', function () {
    var s = weekSummary(S.days, wk), w = S.weeks[wk] || {};
    var md = '# 주간 회고 ' + s.start + ' ~ ' + s.end + '\n\n- 집중 ' + s.focus + '번 (' + s.minutes + '분) · 마친 일 ' + s.done + '개\n\n## 한 줄 일기\n' + s.diaries.map(function (x) { return '- ' + x.day + ' ' + x.text; }).join('\n') + '\n\n## 잘한 것\n' + (w.good || '') + '\n\n## 아쉬운 것\n' + (w.bad || '') + '\n\n## 다음 주 한 가지\n' + (w.next || '') + '\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = '주간회고_' + s.start + '.md'; a.click();
  });
  document.addEventListener('wtab', function (e) { if (e.detail === 'yard') renderWeek(); if (e.detail === 'deck') renderDay(); });
  renderDay(); renderWeek();
})(typeof window !== 'undefined' ? window : this);
