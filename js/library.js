// 온-이음 · 서재(독서 · 작품 · 여행) — ① 독서감상 노트 ② 작품모음 → 공개용 페이지 ③ 세계지도 여행 코스(나라 → 주제·일수 → 코스 · 회화 10문장 · 예산 제안)
// 기록은 이 기기(localStorage)에만. 여행 예산은 대략적인 "제안"까지만이고 예약은 직접 한다.
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- 독서 ----------
  function bookStats(books, year) {
    var y = String(year), done = books.filter(function (b) { return b.status === 'done' && String(b.date || '').slice(0, 4) === y; });
    var months = []; for (var i = 1; i <= 12; i++) months.push(0);
    done.forEach(function (b) { var m = +String(b.date).slice(5, 7); if (m) months[m - 1]++; });
    var tags = {}; books.forEach(function (b) { (b.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
    var rated = done.filter(function (b) { return b.rating; });
    return { year: y, done: done.length, months: months, tags: tags, avg: rated.length ? Math.round(rated.reduce(function (a, b) { return a + +b.rating; }, 0) / rated.length * 10) / 10 : 0 };
  }
  function booksToMarkdown(books) {
    return '# 독서 기록\n\n' + books.map(function (b) {
      return '## ' + b.title + (b.author ? ' — ' + b.author : '') + '\n' + [b.date ? '- 날짜: ' + b.date : '', b.rating ? '- 별점: ' + '★'.repeat(+b.rating) : '', (b.tags || []).length ? '- 태그: ' + b.tags.join(', ') : '', b.quote ? '\n> ' + b.quote.replace(/\n/g, '\n> ') : '', b.note ? '\n' + b.note : ''].filter(Boolean).join('\n');
    }).join('\n\n') + '\n';
  }

  // ---------- 작품 → 공개용 페이지 ----------
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : ''; }
  function publicPage(works, o) {
    o = o || {}; var list = works.filter(function (w) { return w.pub; });
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(o.title || '작품모음') + '</title>' +
      '<style>body{font-family:"Noto Sans KR",system-ui,sans-serif;background:#FAF6EE;color:#2E2A25;margin:0;padding:32px 18px}main{max-width:960px;margin:0 auto}h1{font-family:"Gowun Batang",serif}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}.c{background:#fff;border:1px solid #E3DACB;border-radius:14px;padding:16px}.c small{color:#6B6258}a{color:#B5531F}</style></head><body><main>' +
      '<h1>' + esc(o.title || '작품모음') + '</h1>' + (o.intro ? '<p>' + esc(o.intro) + '</p>' : '') + '<div class="g">' +
      list.map(function (w) { var u = safeUrl(w.link); return '<article class="c"><small>' + esc([w.kind, w.date].filter(Boolean).join(' · ')) + '</small><h2 style="font-size:18px;margin:4px 0">' + esc(w.title) + '</h2><p>' + esc(w.desc || '') + '</p>' + (u ? '<a href="' + esc(u) + '" rel="noopener">보기 →</a>' : '') + '</article>'; }).join('') +
      '</div><p><small>만든 날 ' + esc(o.date || '') + ' · 온-이음 서재</small></p></main></body></html>';
  }

  // ---------- 여행 ----------
  function proj(lat, lon) { return [(lon + 180) / 360 * 1000, (90 - lat) / 180 * 500]; }
  // 단순화한 대륙 윤곽(경도, 위도) — 모양 참고용
  var LAND = [
    [[-168, 66], [-140, 70], [-95, 72], [-80, 63], [-60, 55], [-53, 47], [-70, 43], [-76, 35], [-81, 25], [-97, 26], [-97, 18], [-87, 15], [-78, 8], [-83, 8], [-92, 14], [-105, 20], [-112, 30], [-118, 34], [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 60]],
    [[-78, 8], [-60, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-65, -42], [-68, -55], [-74, -50], [-72, -35], [-71, -18], [-81, -5], [-80, 1]],
    [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 67], [40, 45], [28, 41], [22, 37], [12, 38], [15, 41], [8, 44], [3, 42]],
    [[-6, 50], [2, 51], [-2, 56], [-5, 58], [-6, 55]],
    [[-17, 21], [-10, 30], [-5, 36], [10, 37], [20, 31], [32, 31], [35, 28], [43, 12], [51, 12], [40, -2], [40, -15], [33, -26], [20, -35], [17, -29], [12, -17], [9, -1], [9, 4], [-8, 4], [-17, 14]],
    [[28, 41], [40, 45], [40, 67], [60, 70], [80, 73], [110, 77], [140, 72], [180, 68], [178, 62], [160, 58], [142, 52], [140, 45], [130, 42], [129, 35], [126, 35], [125, 39], [122, 40], [121, 31], [115, 22], [108, 21], [106, 10], [100, 13], [103, 1], [98, 8], [92, 22], [80, 15], [77, 8], [72, 21], [67, 25], [57, 25], [52, 27], [56, 18], [44, 13], [35, 28], [35, 36]],
    [[130, 31], [135, 34], [141, 38], [142, 45], [140, 41], [133, 35]],
    [[120, 22], [122, 25], [121, 23]],
    [[95, 5], [106, -6], [115, -8], [110, -2], [100, -1]], [[109, 2], [118, 7], [119, 0], [116, -4], [110, -2]],
    [[114, -22], [122, -18], [131, -12], [137, -12], [142, -11], [146, -19], [153, -28], [150, -37], [141, -38], [131, -31], [115, -34]],
    [[172, -34], [178, -38], [174, -41], [167, -46], [172, -43]]
  ];
  function landPaths() { return LAND.map(function (p) { return 'M' + p.map(function (q) { var x = proj(q[1], q[0]); return x[0].toFixed(1) + ',' + x[1].toFixed(1); }).join('L') + 'Z'; }); }

  function plan(country, days, themes) {
    days = Math.max(1, Math.min(+days || 4, 21)); themes = themes && themes.length ? themes : null;
    var cities = country.cities.map(function (c, i) {
      var sc = 0; Object.keys(c.spots).forEach(function (k) { if (!themes || themes.indexOf(k) > -1) sc += c.spots[k].length; });
      return { c: c, i: i, score: sc, days: 0 };
    });
    var chosen = cities.slice().sort(function (a, b) { return b.score - a.score || a.i - b.i; }).filter(function (x) { return x.score > 0 || !themes; });
    if (!chosen.length) chosen = cities.slice(0, 1);
    var left = days, pick = [];
    chosen.forEach(function (x) { if (left <= 0) return; x.days = Math.min(x.c.minDays, left); left -= x.days; pick.push(x); });
    for (var k = 0; left > 0; k++) { pick[k % pick.length].days++; left--; }
    pick.sort(function (a, b) { return a.i - b.i; });
    var out = [], d = 1;
    pick.forEach(function (x) {
      var keys = Object.keys(x.c.spots), first = keys.filter(function (t) { return !themes || themes.indexOf(t) > -1; }), rest = keys.filter(function (t) { return first.indexOf(t) < 0; });
      var spots = []; first.concat(rest).forEach(function (t) { x.c.spots[t].forEach(function (s) { spots.push({ theme: t, spot: s, pref: first.indexOf(t) > -1 }); }); });
      var per = Math.max(1, Math.min(3, Math.ceil(spots.length / x.days)));
      for (var j = 0; j < x.days; j++) {
        var items = spots.slice(j * per, j * per + per);
        out.push({ day: d++, city: x.c.name, items: items.length ? items : [{ theme: 'free', spot: '자유 시간 · 동네 산책과 카페', pref: false }], move: j === 0 && out.length > 0 });
      }
    });
    var b = country.daily, f = country.flight;
    return { country: country.name, days: days, plan: out, cities: pick.map(function (x) { return { name: x.c.name, days: x.days }; }), budget: { low: b[0] * days + f[0], high: b[1] * days + f[1], daily: b, flight: f } };
  }

  var API = { bookStats: bookStats, booksToMarkdown: booksToMarkdown, publicPage: publicPage, safeUrl: safeUrl, proj: proj, LAND: LAND, landPaths: landPaths, plan: plan };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnLibrary = API;
  if (typeof document === 'undefined' || !document.getElementById('libApp')) return;

  // ================= 화면 =================
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'onieum-library';
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  S.books = S.books || []; S.works = S.works || []; S.trips = S.trips || [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 부족해요'); } }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 1800); }
  function download(text, name, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); }
  function today() { return new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); }
  var ST = { reading: '읽는 중', done: '다 읽음', want: '읽고 싶음' };

  // ----- ① 독서 -----
  var bEdit = -1, bFilter = 'all';
  function renderBooks() {
    var y = new Date().getFullYear(), st = bookStats(S.books, y), max = Math.max(1, Math.max.apply(null, st.months)), q = $('bQ').value.trim();
    $('bStats').innerHTML = '<div class="w-row"><div><span class="note-s">' + y + '년 다 읽은 책</span><div class="big-num">' + st.done + '</div></div><div><span class="note-s">평균 별점</span><div class="big-num" style="font-size:28px">' + (st.avg || '—') + '</div></div></div>' +
      '<div style="display:flex;gap:4px;align-items:flex-end;height:60px;margin-top:8px">' + st.months.map(function (n, i) { return '<div title="' + (i + 1) + '월 ' + n + '권" style="flex:1;background:var(--oak);opacity:' + (n ? 1 : .2) + ';height:' + Math.max(4, n / max * 56) + 'px;border-radius:3px"></div>'; }).join('') + '</div><div class="note-s" style="display:flex;justify-content:space-between"><span>1월</span><span>12월</span></div>' +
      '<p style="margin:8px 0 0">' + Object.keys(st.tags).map(function (t) { return '<span class="chip-s oak">' + esc(t) + ' ' + st.tags[t] + '</span>'; }).join('') + '</p>';
    var list = S.books.map(function (b, i) { return { b: b, i: i }; }).filter(function (x) { return (bFilter === 'all' || x.b.status === bFilter) && (!q || (x.b.title + x.b.author + (x.b.tags || []).join() + x.b.note).indexOf(q) > -1); });
    $('bList').innerHTML = list.map(function (x) {
      var b = x.b; return '<article class="card-s"><div class="w-row"><b style="font:700 16px var(--font-display)">' + esc(b.title) + '</b><span class="muted">' + esc(b.author || '') + '</span><span class="sp" style="flex:1"></span><span class="chip-s ' + (b.status === 'done' ? 'garden' : b.status === 'reading' ? 'ember' : '') + '">' + ST[b.status] + '</span><button class="btn-s" data-bedit="' + x.i + '">고치기</button></div>' +
        '<p class="note-s" style="margin:2px 0">' + esc(b.date || '') + (b.rating ? ' · ' + '★'.repeat(+b.rating) : '') + ' ' + (b.tags || []).map(function (t) { return '#' + esc(t); }).join(' ') + '</p>' +
        (b.quote ? '<blockquote style="margin:6px 0;padding-left:10px;border-left:3px solid var(--oak);font-family:var(--font-display)">' + esc(b.quote) + '</blockquote>' : '') + (b.note ? '<p style="white-space:pre-wrap;margin:4px 0 0;font-size:14px">' + esc(b.note) + '</p>' : '') + '</article>';
    }).join('') || '<p class="note-s">아직 기록이 없어요. 왼쪽에 첫 책을 적어 보세요.</p>';
  }
  function fillBook(b) {
    $('bTitle').value = b ? b.title : ''; $('bAuthor').value = b ? b.author || '' : ''; $('bDate').value = b ? b.date || '' : today();
    $('bStatus').value = b ? b.status : 'done'; $('bRating').value = b ? b.rating || '' : ''; $('bTags').value = b ? (b.tags || []).join(', ') : '';
    $('bQuote').value = b ? b.quote || '' : ''; $('bNote').value = b ? b.note || '' : '';
    $('bSubmit').textContent = b ? '고친 내용 저장' : '기록하기'; $('bDel').hidden = !b;
  }
  $('bForm').addEventListener('submit', function (e) {
    e.preventDefault(); var b = { title: $('bTitle').value.trim(), author: $('bAuthor').value.trim(), date: $('bDate').value, status: $('bStatus').value, rating: $('bRating').value, tags: $('bTags').value.split(/[,#]/).map(function (t) { return t.trim(); }).filter(Boolean), quote: $('bQuote').value.trim(), note: $('bNote').value.trim() };
    if (!b.title) return toast('책 제목을 적어 주세요');
    if (bEdit > -1) S.books[bEdit] = b; else S.books.unshift(b);
    bEdit = -1; save(); fillBook(null); renderBooks(); toast('기록했어요');
  });
  $('bDel').addEventListener('click', function () { if (bEdit > -1 && window.confirm('이 기록을 지울까요?')) { S.books.splice(bEdit, 1); bEdit = -1; save(); fillBook(null); renderBooks(); } });
  $('bList').addEventListener('click', function (e) { var b = e.target.closest('[data-bedit]'); if (b) { bEdit = +b.dataset.bedit; fillBook(S.books[bEdit]); $('bTitle').focus(); } });
  $('bQ').addEventListener('input', renderBooks);
  $('bFilters').addEventListener('click', function (e) { var b = e.target.closest('[data-bf]'); if (!b) return; bFilter = b.dataset.bf; [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); renderBooks(); });
  $('bExport').addEventListener('click', function () { download(booksToMarkdown(S.books), '독서기록_' + today() + '.md', 'text/markdown'); });

  // ----- ② 작품 -----
  var wEdit = -1;
  function renderWorks() {
    $('wList').innerHTML = S.works.map(function (w, i) {
      return '<article class="card-s"><div class="w-row"><b>' + esc(w.title) + '</b><span class="muted note-s">' + esc([w.kind, w.date].filter(Boolean).join(' · ')) + '</span><span style="flex:1"></span>' +
        '<label class="chip-s ' + (w.pub ? 'garden' : '') + '" style="cursor:pointer"><input type="checkbox" data-wpub="' + i + '"' + (w.pub ? ' checked' : '') + '> 공개 후보</label><button class="btn-s" data-wedit="' + i + '">고치기</button></div>' +
        (w.desc ? '<p style="margin:4px 0 0;font-size:14px">' + esc(w.desc) + '</p>' : '') + (safeUrl(w.link) ? '<a class="note-s" href="' + esc(safeUrl(w.link)) + '" target="_blank" rel="noopener">' + esc(w.link) + '</a>' : '') + '</article>';
    }).join('') || '<p class="note-s">작품 카드를 만들어 모아 두세요. 수업 자료, 글, 그림, 디자인 무엇이든요.</p>';
    $('wPubInfo').textContent = '공개 후보 ' + S.works.filter(function (w) { return w.pub; }).length + '건';
  }
  function fillWork(w) { $('wTitle').value = w ? w.title : ''; $('wKind').value = w ? w.kind : '수업 자료'; $('wDate').value = w ? w.date || '' : today(); $('wLink').value = w ? w.link || '' : ''; $('wDesc').value = w ? w.desc || '' : ''; $('wSubmit').textContent = w ? '고친 내용 저장' : '작품 카드 만들기'; $('wDel').hidden = !w; }
  $('wForm').addEventListener('submit', function (e) {
    e.preventDefault(); var w = { title: $('wTitle').value.trim(), kind: $('wKind').value, date: $('wDate').value, link: $('wLink').value.trim(), desc: $('wDesc').value.trim(), pub: wEdit > -1 ? S.works[wEdit].pub : false };
    if (!w.title) return toast('작품 이름을 적어 주세요');
    if (wEdit > -1) S.works[wEdit] = w; else S.works.unshift(w); wEdit = -1; save(); fillWork(null); renderWorks();
  });
  $('wDel').addEventListener('click', function () { if (wEdit > -1 && window.confirm('이 작품 카드를 지울까요?')) { S.works.splice(wEdit, 1); wEdit = -1; save(); fillWork(null); renderWorks(); } });
  $('wList').addEventListener('click', function (e) { var b = e.target.closest('[data-wedit]'); if (b) { wEdit = +b.dataset.wedit; fillWork(S.works[wEdit]); $('wTitle').focus(); } });
  $('wList').addEventListener('change', function (e) { var c = e.target.closest('[data-wpub]'); if (c) { S.works[+c.dataset.wpub].pub = c.checked; save(); renderWorks(); } });
  $('wPublic').addEventListener('click', function () {
    if (!S.works.some(function (w) { return w.pub; })) return toast('공개 후보에 체크한 작품이 없어요');
    if (!window.confirm('공개 후보만 담은 HTML 파일을 내려받아요. 올리기(게시)는 내용을 확인한 뒤 직접 하세요. 계속할까요?')) return;
    download(publicPage(S.works, { title: $('wPageTitle').value || '작품모음', intro: $('wPageIntro').value, date: today() }), '작품모음.html', 'text/html');
  });

  // ----- ③ 여행 -----
  var TR = null, cur = null, themesSel = [];
  function loadTravel() {
    if (TR) return Promise.resolve(TR);
    return fetch('../data/travel.json').then(function (r) { return r.json(); }).then(function (d) { TR = d; return d; });
  }
  function renderMap() {
    var pins = TR.countries.map(function (c) { var p = proj(c.lat, c.lon); return '<g class="pin' + (cur && cur.id === c.id ? ' on' : '') + '" data-c="' + c.id + '" tabindex="0" role="button" aria-label="' + esc(c.name) + '"><circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="6"/><text x="' + (p[0] + (c.dx || 10)).toFixed(1) + '" y="' + (p[1] + (c.dy || 4)).toFixed(1) + '"' + (c.dx < 0 ? ' text-anchor="end"' : '') + '>' + esc(c.name) + '</text></g>'; }).join('');
    var home = proj(37.5, 127);
    $('map').innerHTML = '<svg viewBox="0 28 1000 390" role="img" aria-label="세계지도(단순화)"><rect x="0" y="28" width="1000" height="390" class="sea"/>' + landPaths().map(function (d) { return '<path d="' + d + '" class="land"/>'; }).join('') +
      '<circle cx="' + home[0] + '' + '" cy="' + home[1] + '" r="5" class="home"/><text x="' + (home[0] + 8) + '" y="' + (home[1] - 6) + '" class="hl">서울</text>' + pins + '</svg>';
    $('countryChips').innerHTML = TR.countries.map(function (c) { return '<button class="btn-s' + (cur && cur.id === c.id ? ' on' : '') + '" data-c="' + c.id + '">' + esc(c.name) + '</button>'; }).join('');
    $('themeChips').innerHTML = TR.themes.map(function (t) { return '<button class="btn-s' + (themesSel.indexOf(t[0]) > -1 ? ' on' : '') + '" data-th="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('');
  }
  function themeName(k) { var t = TR.themes.filter(function (x) { return x[0] === k; })[0]; return t ? t[1] : '자유'; }
  function renderPlan() {
    if (!cur) { $('tripOut').innerHTML = '<p class="note-s">지도에서 나라를 누르세요.</p>'; return; }
    var r = plan(cur, $('tDays').value, themesSel);
    $('tripOut').innerHTML = '<h3 style="font:700 20px var(--font-display);margin:0">' + esc(cur.name) + ' · ' + r.days + '일</h3><p class="note-s" style="margin:2px 0 10px">' + r.cities.map(function (c) { return esc(c.name) + ' ' + c.days + '일'; }).join(' → ') + '</p>' +
      '<ol class="mini-list">' + r.plan.map(function (d) { return '<li style="display:block;border-left:3px solid var(--pool);padding-left:10px"><b>' + d.day + '일째 · ' + esc(d.city) + '</b>' + (d.move ? ' <small class="muted">(이동하는 날)</small>' : '') + '<br>' + d.items.map(function (it) { return '<span class="chip-s' + (it.pref ? ' ember' : '') + '">' + esc(themeName(it.theme)) + '</span> ' + esc(it.spot); }).join('<br>') + '</li>'; }).join('') + '</ol>' +
      '<div class="card-s" style="margin-top:12px"><h3>예산 제안 (1인)</h3><p style="margin:0"><b>' + r.budget.low + '만 ~ ' + r.budget.high + '만 원</b></p><p class="note-s">항공 왕복 ' + r.budget.flight[0] + '~' + r.budget.flight[1] + '만 + 하루 ' + r.budget.daily[0] + '~' + r.budget.daily[1] + '만 × ' + r.days + '일 · 2026년 대략값이에요. 성수기·환율에 따라 크게 달라지고, 예약은 직접 하세요.</p></div>' +
      '<div class="card-s"><h3>' + esc(cur.lang) + ' 회화 10문장</h3><table class="tt-ph"><tbody>' + cur.phrases.map(function (p) { return '<tr><td>' + esc(p[0]) + '</td><td><b>' + esc(p[1]) + '</b></td><td class="muted">' + esc(p[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="w-row"><button class="btn-s pri" id="tripSave">이 코스 저장</button><button class="btn-s" id="tripPrint">인쇄</button></div>';
  }
  function renderTrips() {
    $('tripList').innerHTML = S.trips.map(function (t, i) { return '<li><button class="btn-s" data-trip="' + i + '" style="flex:1;text-align:left">' + esc(t.name) + ' · ' + t.days + '일 <small class="muted">' + esc((t.themes || []).map(themeName).join('·')) + '</small></button><button class="btn-s" data-tdel="' + i + '" aria-label="지우기">×</button></li>'; }).join('') || '<li class="note-s">저장한 코스가 없어요.</li>';
  }
  function choose(id) { cur = TR.countries.filter(function (c) { return c.id === id; })[0]; renderMap(); renderPlan(); }
  $('map').addEventListener('click', function (e) { var g = e.target.closest('[data-c]'); if (g) choose(g.dataset.c); });
  $('countryChips').addEventListener('click', function (e) { var g = e.target.closest('[data-c]'); if (g) choose(g.dataset.c); });
  $('map').addEventListener('keydown', function (e) { var g = e.target.closest('[data-c]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(g.dataset.c); } });
  $('themeChips').addEventListener('click', function (e) { var b = e.target.closest('[data-th]'); if (!b) return; var k = b.dataset.th, i = themesSel.indexOf(k); if (i > -1) themesSel.splice(i, 1); else themesSel.push(k); renderMap(); renderPlan(); });
  $('tDays').addEventListener('input', function () { $('tDaysOut').textContent = this.value + '일'; renderPlan(); });
  $('tripOut').addEventListener('click', function (e) {
    if (e.target.id === 'tripSave') { S.trips.unshift({ id: cur.id, name: cur.name, days: +$('tDays').value, themes: themesSel.slice() }); save(); renderTrips(); toast('코스를 저장했어요'); }
    if (e.target.id === 'tripPrint') window.print();
  });
  $('tripList').addEventListener('click', function (e) {
    var o = e.target.closest('[data-trip]'), d = e.target.closest('[data-tdel]');
    if (o) { var t = S.trips[+o.dataset.trip]; themesSel = (t.themes || []).slice(); $('tDays').value = t.days; $('tDaysOut').textContent = t.days + '일'; choose(t.id); }
    if (d) { S.trips.splice(+d.dataset.tdel, 1); save(); renderTrips(); }
  });
  document.addEventListener('wtab', function (e) { if (e.detail === 'travel') loadTravel().then(function () { renderMap(); renderPlan(); renderTrips(); }).catch(function () { $('map').innerHTML = '<p class="note-s">여행 데이터를 불러오지 못했어요. 웹 서버에서 열어 주세요.</p>'; }); });

  fillBook(null); fillWork(null); renderBooks(); renderWorks();
})(typeof window !== 'undefined' ? window : this);
