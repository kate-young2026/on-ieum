// 온-이음 · 가족방 시간표 — 입력 폼 → 고칠 수 있는 주간 시간표 틀 → 인쇄 · 그림(PNG) 내려받기 · 모두 비는 시간
// 아이 이름·일정은 이 기기 브라우저(localStorage)에만 저장한다. 공개 저장소에는 예시(가상) 데이터만 둔다.
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var DAYS = ['월', '화', '수', '목', '금'];
  var THEMES = { green: { name: '초록', c: '#1F6B45', head: '#E2EFE6' }, purple: { name: '보라', c: '#7B4BA8', head: '#E6E3F5' }, blue: { name: '파랑', c: '#5B7FD6', head: '#DDEEE8' }, orange: { name: '주황', c: '#C0602B', head: '#F6E5D8' } };
  var INK = { black: '#2E2A25', red: '#E0241B', blue: '#1F3FD1', green: '#2E8B2E', purple: '#7B3FA8' };
  var BG = { none: '', yellow: '#FBF1D3', violet: '#E8DDF0', sky: '#DDEEF8', pink: '#FBE3E6', mint: '#DDF2E6' };
  // 행 종류: band(등교 같은 회색 띠) · school(학교 수업, 빗금) · lunch(점심) · free(방과 후)
  var TEMPLATES = {
    low: { name: '1~4학년 (40분 수업)', rows: [['8시25분등교', 'band'], ['9시~9:40', 'school'], ['9:50~10:30', 'school'], ['10:40~11:20', 'school'], ['11:30~12:10', 'school'], ['점심시간', 'lunch'], ['13:10~13:50', 'school'], ['14:10~14:50', 'free'], ['15시', 'free'], ['16시', 'free'], ['17시', 'free'], ['18시', 'free'], ['19시', 'free']] },
    high: { name: '5~6학년 (블록 수업)', rows: [['8시25분등교', 'band'], ['9시~10:10', 'school'], ['10:20~11:00', 'school'], ['11:10~11:50', 'school'], ['12시~12:40', 'school'], ['점심시간', 'lunch'], ['13:10~13:50', 'school'], ['14:10~14:50', 'school'], ['15시', 'free'], ['16시', 'free'], ['17시', 'free'], ['18시', 'free'], ['19시', 'free'], ['20시', 'free']] },
    // 중학교: 45분 수업 · 쉬는 시간 10분 · 7교시 + 학원 시간(학교마다 다르니 '시간 칸 고치기'로 맞추기)
    mid: { name: '중학생 (45분 수업 · 7교시)', rows: [['8시30분등교·조회', 'band'], ['1교시 9:00~9:45', 'school'], ['2교시 9:55~10:40', 'school'], ['3교시 10:50~11:35', 'school'], ['4교시 11:45~12:30', 'school'], ['점심시간', 'lunch'], ['5교시 13:20~14:05', 'school'], ['6교시 14:15~15:00', 'school'], ['7교시 15:10~15:55', 'school'], ['16시', 'free'], ['17시', 'free'], ['18시', 'free'], ['19시', 'free'], ['20시', 'free'], ['21시', 'free'], ['22시', 'free']] },
    blank: { name: '빈 틀 (15시~20시)', rows: [['15시', 'free'], ['16시', 'free'], ['17시', 'free'], ['18시', 'free'], ['19시', 'free'], ['20시', 'free']] }
  };
  var MARK = { band: '#', school: '*', lunch: '!', free: '' };

  function uid() { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function newTable(o) {
    o = o || {}; var tp = TEMPLATES[o.template] || TEMPLATES.low;
    return { id: uid(), grade: o.grade || '', name: o.name || '', start: o.start || '', theme: o.theme || 'green', weekend: o.weekend || '토/일',
      rows: tp.rows.map(function (r) { return { label: r[0], kind: r[1] }; }), entries: [] };
  }
  function days(t) { return t.weekend && t.weekend !== '없음' ? DAYS.concat([t.weekend]) : DAYS.slice(); }
  function title(t) { return [t.grade, t.name].filter(Boolean).join(' ') + ' 시간표'; }
  // 행 편집 글 ↔ 행: "#등교" band · "*9시~9:40" school · "!점심시간" lunch · 그 밖 free
  function rowsToText(rows) { return rows.map(function (r) { return (MARK[r.kind] || '') + r.label; }).join('\n'); }
  function textToRows(txt) {
    return String(txt || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var k = l[0] === '#' ? 'band' : l[0] === '*' ? 'school' : l[0] === '!' ? 'lunch' : 'free';
      return { label: k === 'free' ? l : l.slice(1).trim(), kind: k };
    });
  }
  // 행 이름이 바뀌어도 일정이 제자리에 남도록: 같은 이름 → 같은 자리, 없으면 같은 번호(범위 안으로)
  function remapRows(t, newRows) {
    var old = t.rows, map = {};
    old.forEach(function (r, i) { var j = -1; newRows.forEach(function (n, k) { if (j < 0 && n.label === r.label) j = k; }); map[i] = j > -1 ? j : Math.min(i, newRows.length - 1); });
    t.entries = t.entries.map(function (e) { var s = map[e.row], en = map[e.row + e.span - 1]; return Object.assign({}, e, { row: s, span: Math.max(1, en - s + 1) }); })
      .filter(function (e) { return e.row >= 0 && e.row < newRows.length; });
    t.rows = newRows;
    return t;
  }
  // 칸 차지 표: grid[day][row] = entry index | -1
  function occupancy(t) {
    var ds = days(t), g = {};
    ds.forEach(function (d) { g[d] = t.rows.map(function () { return -1; }); });
    t.entries.forEach(function (e, i) { if (!g[e.day]) return; for (var r = e.row; r < Math.min(e.row + e.span, t.rows.length); r++) g[e.day][r] = i; });
    return g;
  }
  function overlaps(t, e, ignoreIdx) {
    return t.entries.some(function (x, i) { return i !== ignoreIdx && x.day === e.day && x.row < e.row + e.span && e.row < x.row + x.span; });
  }
  // 일정 넣기: o = {days:[], row, span, time, title, place, ink, bg}, 겹치면 넣지 않고 겹친 요일을 돌려준다
  function addEntries(t, o) {
    var clash = [], made = [];
    (o.days || []).forEach(function (d) {
      var e = { day: d, row: +o.row, span: Math.max(1, +o.span || 1), time: o.time || '', title: o.title || '', place: o.place || '', ink: o.ink || 'black', bg: o.bg || 'none' };
      if (e.row + e.span > t.rows.length) e.span = t.rows.length - e.row;
      if (overlaps(t, e, -1)) clash.push(d); else made.push(e);
    });
    if (clash.length) return { ok: false, clash: clash };
    t.entries = t.entries.concat(made);
    return { ok: true, added: made.length };
  }
  function updateEntry(t, idx, o) {
    var e = Object.assign({}, t.entries[idx], o); e.row = +e.row; e.span = Math.max(1, +e.span || 1);
    if (e.row + e.span > t.rows.length) e.span = t.rows.length - e.row;
    if (overlaps(t, e, idx)) return { ok: false, clash: [e.day] };
    t.entries[idx] = e; return { ok: true };
  }
  // 여러 시간표에서 모두 비는 방과 후 칸: 행 이름이 같은 free 행끼리 비교
  function freeSlots(tables) {
    if (!tables.length) return [];
    var labels = tables[0].rows.filter(function (r) { return r.kind === 'free'; }).map(function (r) { return r.label; })
      .filter(function (l) { return tables.every(function (t) { return t.rows.some(function (r) { return r.label === l; }); }); });
    var occ = tables.map(occupancy);
    return DAYS.map(function (d) {
      return { day: d, free: labels.filter(function (l) {
        return tables.every(function (t, i) { var r = -1; t.rows.forEach(function (x, k) { if (x.label === l) r = k; }); return occ[i][d][r] === -1; });
      }) };
    });
  }
  function entryLines(e) { return [e.time, e.title].concat(String(e.place || '').split(/\n/)).filter(function (s) { return String(s).trim(); }); }

  // 예시(가상) 시간표 — 실제 가족 정보 아님
  function sample() {
    var t = newTable({ grade: '2학년', name: '예시 어린이', start: '2026.12월부터', theme: 'green', template: 'low' });
    addEntries(t, { days: ['월'], row: 7, span: 1, time: '13:20~14:40', title: '바둑 A', place: '과학실(예시)', ink: 'red' });
    addEntries(t, { days: ['화', '목'], row: 7, span: 1, time: '14:10~15:30', title: '방과후 과학', place: '2층 교실(예시)', bg: 'yellow' });
    addEntries(t, { days: ['월', '수', '금'], row: 8, span: 1, title: '돌봄교실', place: '15시 30분 하교', ink: 'green' });
    addEntries(t, { days: ['월', '목'], row: 9, span: 1, title: '피아노', place: '16시' });
    addEntries(t, { days: ['월', '수', '금'], row: 10, span: 1, title: '태권도', place: '' });
    addEntries(t, { days: ['수'], row: 11, span: 2, time: '18시', title: '수학 학습지', place: '', ink: 'blue' });
    return t;
  }
  // 중학생 예시(가상의 학생) — 실제 가족 이름·일정은 저장소에 넣지 않는다
  function sampleMid() {
    var t = newTable({ grade: '중1', name: '예시 학생', start: '2026.12월부터', theme: 'blue', template: 'mid' });
    addEntries(t, { days: ['수'], row: 8, span: 1, title: '동아리', place: '7교시(예시)', bg: 'sky' });
    addEntries(t, { days: ['월', '수', '금'], row: 10, span: 2, time: '17:00~18:50', title: '수학 학원', place: '(예시)', ink: 'blue' });
    addEntries(t, { days: ['화', '목'], row: 10, span: 2, time: '17:00~18:50', title: '영어 학원', place: '(예시)', ink: 'red' });
    addEntries(t, { days: ['화', '목'], row: 9, span: 1, title: '운동', place: '줄넘기·농구', ink: 'green' });
    addEntries(t, { days: ['월', '화', '수', '목', '금'], row: 13, span: 2, title: '숙제·복습', place: '', bg: 'yellow' });
    addEntries(t, { days: ['토/일'], row: 9, span: 2, title: '독서', place: '도서관' });
    return t;
  }

  var API = { DAYS: DAYS, THEMES: THEMES, INK: INK, BG: BG, TEMPLATES: TEMPLATES, newTable: newTable, days: days, title: title, rowsToText: rowsToText, textToRows: textToRows, remapRows: remapRows, occupancy: occupancy, overlaps: overlaps, addEntries: addEntries, updateEntry: updateEntry, freeSlots: freeSlots, entryLines: entryLines, sample: sample, sampleMid: sampleMid };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnTimetable = API;
  if (typeof document === 'undefined' || !document.getElementById('ttApp')) return;

  // ================= 화면 =================
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'onieum-timetable';
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } })();
  if (!S || !S.tables || !S.tables.length) S = { tables: [sample(), sampleMid()], cur: 0, isSample: true };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 부족해요'); } }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 2000); }
  function T() { return S.tables[S.cur] || S.tables[0]; }
  var editIdx = -1;

  function sheetHTML(t, clickable) {
    var th = THEMES[t.theme] || THEMES.green, ds = days(t), occ = occupancy(t), html = '';
    html += '<div class="tt-sheet" style="--tt:' + th.c + ';--tth:' + th.head + '">' +
      '<h2 class="tt-title">[ <span class="g">' + esc(t.grade) + ' ' + esc(t.name) + '</span> <span class="s">시간표</span> ]</h2>' +
      '<p class="tt-start">' + esc(t.start) + '</p><table class="tt-grid"><colgroup><col class="c-time">' + ds.map(function (d, i) { return '<col' + (i > 4 ? ' class="c-we"' : '') + '>'; }).join('') + '</colgroup>' +
      '<thead><tr><th>시간</th>' + ds.map(function (d) { return '<th>' + esc(d) + '</th>'; }).join('') + '</tr></thead><tbody>';
    t.rows.forEach(function (r, ri) {
      html += '<tr class="k-' + r.kind + '"><th>' + esc(r.label) + '</th>';
      ds.forEach(function (d) {
        var ei = occ[d][ri];
        if (ei > -1) {
          var e = t.entries[ei]; if (e.row !== ri) return;
          var lines = entryLines(e);
          html += '<td rowspan="' + e.span + '" class="ent"' + (clickable ? ' data-ent="' + ei + '" tabindex="0"' : '') + ' style="color:' + (INK[e.ink] || INK.black) + (BG[e.bg] ? ';background:' + BG[e.bg] : '') + '">' +
            lines.map(function (l, k) { return '<span class="' + (l === e.title ? 'tt-n' : 'tt-s') + '">' + esc(l) + '</span>'; }).join('') + '</td>';
        } else html += '<td' + (clickable ? ' data-cell="' + esc(d) + '|' + ri + '"' : '') + '></td>';
      });
      html += '</tr>';
    });
    return html + '</tbody></table></div>';
  }

  // ----- PNG 그리기 (캔버스) -----
  function wrap(ctx, s, w) {
    var out = [], line = '';
    String(s).split('').forEach(function (ch) { if (ctx.measureText(line + ch).width > w && line) { out.push(line); line = ch.trim() ? ch : ''; } else line += ch; });
    if (line) out.push(line); return out;
  }
  function drawPNG(t, scale) {
    scale = scale || 2;
    var th = THEMES[t.theme] || THEMES.green, ds = days(t), occ = occupancy(t);
    var W = 900, pad = 26, frame = 8, timeW = 128, weW = ds.length > 5 ? 70 : 0, dayW = (W - pad * 2 - frame * 2 - timeW - weW) / 5, headH = 26;
    var rowH = t.rows.map(function (r) { return r.kind === 'free' ? 44 : 22; });
    var font = '"Noto Sans KR", "Malgun Gothic", sans-serif', c = document.createElement('canvas'), ctx = c.getContext('2d');
    // 일정 글이 들어가도록 행 높이 늘리기
    ctx.font = '13px ' + font;
    t.entries.forEach(function (e) {
      if (!occ[e.day]) return; var cw = (ds.indexOf(e.day) > 4 ? weW : dayW) - 8, n = 0;
      entryLines(e).forEach(function (l) { n += wrap(ctx, l, cw).length; });
      var need = n * 17 + 10, have = 0; for (var r = e.row; r < e.row + e.span; r++) have += rowH[r];
      if (need > have) { var add = (need - have) / e.span; for (r = e.row; r < e.row + e.span; r++) rowH[r] += add; }
    });
    var gridH = headH + rowH.reduce(function (a, b) { return a + b; }, 0), H = 130 + gridH + frame * 2 + pad;
    c.width = W * scale; c.height = H * scale; ctx.scale(scale, scale);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 40px ' + font; ctx.fillStyle = th.c; ctx.fillText('[ ' + [t.grade, t.name].filter(Boolean).join(' ') + ' ', W / 2 - 50, 52);
    var tw = ctx.measureText('[ ' + [t.grade, t.name].filter(Boolean).join(' ') + ' ').width;
    ctx.fillStyle = '#555'; ctx.textAlign = 'left'; ctx.fillText('시간표 ', W / 2 - 50 + tw / 2, 52);
    var tw2 = ctx.measureText('시간표 ').width; ctx.fillStyle = th.c; ctx.fillText(']', W / 2 - 50 + tw / 2 + tw2, 52);
    ctx.textAlign = 'right'; ctx.font = '700 16px ' + font; ctx.fillStyle = '#444'; ctx.fillText(t.start || '', W - pad, 106);
    var x0 = pad, y0 = 120; ctx.fillStyle = th.c; ctx.fillRect(x0, y0, W - pad * 2, gridH + frame * 2);
    var gx = x0 + frame, gy = y0 + frame, cols = [timeW].concat(ds.map(function (d, i) { return i > 4 ? weW : dayW; }));
    var colX = []; cols.reduce(function (x, w) { colX.push(x); return x + w; }, gx);
    var rowY = []; rowH.reduce(function (y, h) { rowY.push(y); return y + h; }, gy + headH);
    ctx.fillStyle = '#fff'; ctx.fillRect(gx, gy, W - pad * 2 - frame * 2, gridH);
    ctx.fillStyle = th.head; ctx.fillRect(gx, gy, W - pad * 2 - frame * 2, headH);
    ctx.lineWidth = 1; ctx.strokeStyle = '#333'; ctx.textAlign = 'center';
    ctx.font = '700 13px ' + font; ctx.fillStyle = '#222';
    ['시간'].concat(ds).forEach(function (d, i) { ctx.fillText(d, colX[i] + cols[i] / 2, gy + headH / 2); ctx.strokeRect(colX[i], gy, cols[i], headH); });
    t.rows.forEach(function (r, ri) {
      var y = rowY[ri], h = rowH[ri];
      ctx.fillStyle = r.kind === 'band' ? '#F7EEE9' : r.kind === 'lunch' ? '#FBF3DC' : '#fff'; ctx.fillRect(colX[0], y, cols[0], h);
      ctx.fillStyle = r.kind === 'band' || r.kind === 'lunch' ? '#A9A39B' : '#222'; ctx.font = (r.kind === 'free' ? '' : '700 ') + '12px ' + font;
      ctx.fillText(r.label, colX[0] + cols[0] / 2, y + h / 2); ctx.strokeRect(colX[0], y, cols[0], h);
      ds.forEach(function (d, di) {
        var x = colX[di + 1], w = cols[di + 1], ei = occ[d][ri];
        if (ei > -1) return;
        ctx.fillStyle = r.kind === 'lunch' ? '#FBF3DC' : r.kind === 'band' ? '#F7EEE9' : '#fff'; ctx.fillRect(x, y, w, h);
        if (r.kind === 'school' || r.kind === 'band') { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.strokeStyle = '#D8D8D8'; for (var k = -h; k < w; k += 6) { ctx.beginPath(); ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); ctx.stroke(); } ctx.restore(); }
        ctx.strokeStyle = '#333'; ctx.strokeRect(x, y, w, h);
      });
    });
    t.entries.forEach(function (e) {
      var di = ds.indexOf(e.day); if (di < 0) return;
      var x = colX[di + 1], w = cols[di + 1], y = rowY[e.row], h = 0; for (var r = e.row; r < e.row + e.span && r < rowH.length; r++) h += rowH[r];
      ctx.fillStyle = BG[e.bg] || '#fff'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#333'; ctx.strokeRect(x, y, w, h);
      var lines = []; entryLines(e).forEach(function (l) { ctx.font = (l === e.title ? '700 ' : '') + '13px ' + font; wrap(ctx, l, w - 8).forEach(function (p) { lines.push([p, l === e.title]); }); });
      var ty = y + h / 2 - (lines.length - 1) * 17 / 2; ctx.fillStyle = INK[e.ink] || INK.black;
      lines.forEach(function (p, k) { ctx.font = (p[1] ? '700 14px ' : '12px ') + font; ctx.fillText(p[0], x + w / 2, ty + k * 17); });
    });
    return c;
  }

  // ----- 그리기 -----
  function renderTabs() {
    $('ttTabs').innerHTML = S.tables.map(function (t, i) { return '<button class="btn-s' + (i === S.cur ? ' on' : '') + '" data-tt="' + i + '">' + esc(title(t)) + '</button>'; }).join('');
    $('ttSampleNote').hidden = !S.isSample;
  }
  function renderSettings() {
    var t = T();
    $('sGrade').value = t.grade; $('sName').value = t.name; $('sStart').value = t.start; $('sTheme').value = t.theme; $('sWeekend').value = t.weekend || '없음';
    $('sRows').value = rowsToText(t.rows);
  }
  function renderForm() {
    var t = T(), ds = days(t), e = editIdx > -1 ? t.entries[editIdx] : null;
    $('fDays').innerHTML = ds.map(function (d) { return '<label class="chip-s" style="cursor:pointer"><input type="checkbox" value="' + esc(d) + '"' + (e && e.day === d ? ' checked' : '') + (e ? ' disabled' : '') + '> ' + esc(d) + '</label>'; }).join('');
    var opts = t.rows.map(function (r, i) { return '<option value="' + i + '">' + esc(r.label) + '</option>'; }).join('');
    $('fFrom').innerHTML = opts; $('fTo').innerHTML = opts;
    if (e) { $('fFrom').value = e.row; $('fTo').value = e.row + e.span - 1; $('fTime').value = e.time; $('fTitle').value = e.title; $('fPlace').value = e.place; $('fInk').value = e.ink; $('fBg').value = e.bg; }
    else { var free = t.rows.findIndex(function (r) { return r.kind === 'free'; }); $('fFrom').value = Math.max(0, free); $('fTo').value = Math.max(0, free); }
    $('fSubmit').textContent = e ? '고친 내용 저장' : '시간표에 넣기';
    $('fDel').hidden = !e; $('fNew').hidden = !e;
    $('fHead').textContent = e ? '일정 고치기 · ' + e.day + '요일' : '일정 넣기';
  }
  function renderSheet() { $('ttSheet').innerHTML = sheetHTML(T(), true); renderFree(); }
  function renderFree() {
    if (S.tables.length < 2) { $('freeOut').innerHTML = '<p class="note-s">시간표가 두 개 이상이면 모두 비는 방과 후 시간을 찾아 드려요(가족 외출·병원 예약 잡기).</p>'; return; }
    var r = freeSlots(S.tables);
    $('freeOut').innerHTML = '<ul class="mini-list">' + r.map(function (x) { return '<li><b style="width:2em">' + x.day + '</b><span class="sp">' + (x.free.length ? x.free.map(function (l) { return '<span class="chip-s garden">' + esc(l) + '</span>'; }).join('') : '<span class="muted">모두 비는 시간이 없어요</span>') + '</span></li>'; }).join('') + '</ul>';
  }
  function all() { renderTabs(); renderSettings(); renderForm(); renderSheet(); }
  function touched() { if (S.isSample) S.isSample = false; save(); renderTabs(); }

  $('ttTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tt]'); if (b) { S.cur = +b.dataset.tt; editIdx = -1; save(); all(); } });
  $('ttNew').addEventListener('click', function () {
    var t = newTable({ template: $('sTpl').value, theme: ['green', 'purple', 'blue', 'orange'][S.tables.length % 4], start: new Date().getFullYear() + '.' + (new Date().getMonth() + 1) + '월부터' });
    t.grade = '학년'; t.name = '이름';
    if (S.isSample) { S.tables = []; S.isSample = false; }
    S.tables.push(t); S.cur = S.tables.length - 1; editIdx = -1; save(); all(); $('sGrade').focus(); $('sGrade').select();
  });
  $('ttDup').addEventListener('click', function () { var c = JSON.parse(JSON.stringify(T())); c.id = 't' + Date.now(); c.name += ' (복사)'; S.tables.push(c); S.cur = S.tables.length - 1; touched(); all(); });
  $('ttDel').addEventListener('click', function () {
    if (!window.confirm('"' + title(T()) + '"을(를) 지울까요? 되돌릴 수 없어요.')) return;
    S.tables.splice(S.cur, 1); if (!S.tables.length) { S.tables = [sample(), sampleMid()]; S.isSample = true; } S.cur = 0; editIdx = -1; save(); all();
  });
  ['sGrade', 'sName', 'sStart'].forEach(function (id) { $(id).addEventListener('input', function () { var t = T(); t.grade = $('sGrade').value; t.name = $('sName').value; t.start = $('sStart').value; touched(); renderSheet(); }); });
  $('sTheme').addEventListener('change', function () { T().theme = this.value; touched(); renderSheet(); });
  $('sWeekend').addEventListener('change', function () { var t = T(), old = t.weekend; t.weekend = this.value; t.entries = t.entries.filter(function (e) { return DAYS.indexOf(e.day) > -1 || e.day === old && t.weekend !== '없음'; }).map(function (e) { return DAYS.indexOf(e.day) < 0 ? Object.assign(e, { day: t.weekend }) : e; }); touched(); renderForm(); renderSheet(); });
  $('sRowsApply').addEventListener('click', function () { var rows = textToRows($('sRows').value); if (!rows.length) return toast('행이 하나 이상 있어야 해요'); remapRows(T(), rows); editIdx = -1; touched(); all(); toast('시간 칸을 바꿨어요'); });
  $('sTplApply').addEventListener('click', function () { if (!window.confirm('시간 칸을 "' + TEMPLATES[$('sTpl').value].name + '" 틀로 바꿀까요? 일정은 같은 이름 칸으로 옮겨요.')) return; remapRows(T(), TEMPLATES[$('sTpl').value].rows.map(function (r) { return { label: r[0], kind: r[1] }; })); editIdx = -1; touched(); all(); });

  $('ttSheet').addEventListener('click', function (e) {
    var en = e.target.closest('[data-ent]'), cell = e.target.closest('[data-cell]');
    if (en) { editIdx = +en.dataset.ent; renderForm(); $('fTitle').focus(); }
    else if (cell) {
      var p = cell.dataset.cell.split('|'); editIdx = -1; renderForm();
      $('fDays').querySelectorAll('input').forEach(function (i) { i.checked = i.value === p[0]; });
      $('fFrom').value = p[1]; $('fTo').value = p[1]; $('fTitle').focus();
    }
  });
  $('ttSheet').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset.ent) e.target.click(); });
  $('fFrom').addEventListener('change', function () { if (+$('fTo').value < +this.value) $('fTo').value = this.value; });
  $('ttForm').addEventListener('submit', function (ev) {
    ev.preventDefault(); var t = T(), from = +$('fFrom').value, to = +$('fTo').value;
    if (to < from) { var x = from; from = to; to = x; }
    var o = { row: from, span: to - from + 1, time: $('fTime').value.trim(), title: $('fTitle').value.trim(), place: $('fPlace').value.trim(), ink: $('fInk').value, bg: $('fBg').value };
    if (!o.title && !o.time && !o.place) return toast('이름이나 시간을 적어 주세요');
    var r;
    if (editIdx > -1) r = updateEntry(t, editIdx, o);
    else { o.days = [].map.call($('fDays').querySelectorAll('input:checked'), function (i) { return i.value; }); if (!o.days.length) return toast('요일을 하나 이상 고르세요'); r = addEntries(t, o); }
    if (!r.ok) return toast(r.clash.join('·') + '요일에 이미 일정이 있어요. 그 칸을 눌러 고치세요');
    toast(editIdx > -1 ? '고쳤어요' : r.added + '개 넣었어요');
    if (editIdx < 0) { $('fTime').value = ''; $('fTitle').value = ''; $('fPlace').value = ''; }
    editIdx = -1; touched(); renderForm(); renderSheet();
  });
  $('fDel').addEventListener('click', function () { if (editIdx < 0) return; T().entries.splice(editIdx, 1); editIdx = -1; touched(); renderForm(); renderSheet(); toast('지웠어요'); });
  $('fNew').addEventListener('click', function () { editIdx = -1; renderForm(); });

  // 인쇄 · 내려받기
  function printTables(list) {
    $('printArea').innerHTML = list.map(function (t) { return sheetHTML(t, false); }).join('');
    document.body.classList.add('tt-printing'); window.print();
    setTimeout(function () { document.body.classList.remove('tt-printing'); $('printArea').innerHTML = ''; }, 500);
  }
  $('ttPrint').addEventListener('click', function () { printTables([T()]); });
  $('ttPrintAll').addEventListener('click', function () { printTables(S.tables); });
  function fname(t) { return (title(t).replace(/[\\/:*?"<>|\s]+/g, '_') || '시간표'); }
  function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  $('ttPng').addEventListener('click', function () {
    var t = T(); (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { drawPNG(t, 2).toBlob(function (b) { download(b, fname(t) + '.png'); toast('그림으로 내려받았어요'); }); });
  });
  $('ttJson').addEventListener('click', function () { download(new Blob([JSON.stringify({ app: 'onieum-timetable', v: 1, tables: S.tables }, null, 1)], { type: 'application/json' }), '시간표_백업_' + new Date().toISOString().slice(0, 10) + '.json'); });
  $('ttImport').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function () {
      try { var d = JSON.parse(rd.result); if (!d.tables || !d.tables.length) throw 0; if (S.isSample) S.tables = []; S.tables = S.tables.concat(d.tables); S.isSample = false; S.cur = S.tables.length - d.tables.length; editIdx = -1; save(); all(); toast('시간표 ' + d.tables.length + '개를 불러왔어요'); }
      catch (e) { toast('시간표 백업 파일이 아니에요'); }
    };
    rd.readAsText(f); this.value = '';
  });
  all();

  // 온이음에 올려 둔 시간표(data/family/timetable-winter.json)를 한 번만 탭으로 더한다. 지운 탭은 다시 넣지 않는다.
  if (root.fetch) root.fetch('../data/family/timetable-winter.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.tables) return;
    S.seen = S.seen || [];
    // 올려 둔 시간표가 새 판(rev)이면 같은 id 탭을 새 판으로 바꾼다
    if ((d.rev || 0) > (S.winterRev || 0)) {
      var changed = false;
      d.tables.forEach(function (t) { S.tables.forEach(function (x, i) { if (x.id === t.id) { S.tables[i] = t; changed = true; } }); });
      S.winterRev = d.rev || 0;
      if (changed) { editIdx = -1; save(); all(); }
    }
    var add = d.tables.filter(function (t) { return S.seen.indexOf(t.id) < 0 && !S.tables.some(function (x) { return x.id === t.id; }); });
    d.tables.forEach(function (t) { if (S.seen.indexOf(t.id) < 0) S.seen.push(t.id); });
    if (!add.length) return save();
    if (S.isSample) { S.tables = []; S.isSample = false; S.cur = 0; }
    S.tables = S.tables.concat(add); editIdx = -1; save(); all();
  }).catch(function () {});
})(typeof window !== 'undefined' ? window : this);
