// 온-이음 · 평가실 — ① 서논술형 평가(문항 · 채점기준표 · 예시답안) ② 2028 수능 국어 작전 보드
// 서버·API 키 없이 브라우저에서만 동작. 만든 문항과 작전 보드 체크는 이 기기(localStorage)에만 저장.
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- 한국어 다듬기 ----------
  var HB = 0xAC00;
  function jong(ch) { var c = ch.charCodeAt(0) - HB; return c >= 0 && c < 11172 ? c % 28 : -1; }
  function josa(w, a, b) { var j = jong(String(w).trim().slice(-1)); return w + (j > 0 ? a : b); } // 받침 있으면 a
  function stripEnd(t) { return String(t || '').trim().replace(/[.。]\s*$/, ''); }

  // "…을 설명한다." → "…을 설명하시오." / 쉬운 말(초등)은 "…해 보세요."
  function toCommand(text, easy) {
    var t = stripEnd(text);
    if (/한다$/.test(t)) return t.replace(/한다$/, easy ? '해 보세요' : '하시오') + '.';
    if (easy) return '다음 활동을 해 보세요. "' + t + '."';
    if (/는다$/.test(t)) { var st = t.slice(0, -2); return st + (jong(st.slice(-1)) > 0 ? '으시오' : '시오') + '.'; }
    var m = /(.)다$/.exec(t);
    if (m && jong(m[1]) === 4) return t.slice(0, -2) + String.fromCharCode(m[1].charCodeAt(0) - 4) + '시오.';
    return t + '. 이와 관련하여 답하시오.';
  }
  // "…을 설명한다" → "…을 설명하기"
  function toNoun(p) {
    var t = stripEnd(p);
    if (/(한다|하)$/.test(t)) return t.replace(/(한다|하)$/, '하기');
    if (/는다$/.test(t)) return t.slice(0, -2) + '기';
    var m = /(.)다$/.exec(t);
    if (m && jong(m[1]) === 4) return t.slice(0, -2) + String.fromCharCode(m[1].charCodeAt(0) - 4) + '기';
    return t;
  }
  // 성취기준 문장 → 평가 요소(최대 3개)
  function splitElements(text) {
    var t = stripEnd(text);
    var parts = t.split(/(?:하고|하며|하여)\s+/).map(function (p, i, a) { return i < a.length - 1 ? p + '하' : p; });
    parts = parts.map(toNoun).filter(function (p) { return p.length > 1; });
    if (parts.length > 3) parts = [parts[0], parts[1], parts.slice(2).join(' · ')];
    return parts;
  }
  // 학년군에서 쉬운 말을 쓸지(초등 1~4학년)
  function isEasy(gb) { return /^(1-2|3-4)$/.test(String(gb || '')); }

  // ---------- 서논술형 문항 만들기 ----------
  // std = {code, text, subject, gb}, o = {type:'서술형'|'논술형', points, length}
  function makeEssay(std, o) {
    o = o || {};
    var type = o.type === '논술형' ? '논술형' : '서술형', easy = isEasy(std.gb);
    var points = Math.max(3, Math.min(+o.points || (type === '논술형' ? 20 : 10), 100));
    var length = +o.length || (type === '논술형' ? 800 : 300);
    var els = splitElements(std.text);
    if (els.length < 2) els.push(easy ? '까닭(근거) 쓰기' : '근거와 사례 제시');
    if (type === '논술형') els.push('글의 구성과 표현');
    var n = els.length, each = Math.floor(points / n), rest = points - each * n;
    var rubric = els.map(function (el, i) {
      var p = each + (i < rest ? 1 : 0), hi = p, mid = Math.max(1, Math.round(p * 0.6)), lo = Math.max(1, Math.round(p * 0.3));
      if (mid >= hi) mid = hi - 1; if (lo >= mid) lo = mid - 1;
      var form = el === '글의 구성과 표현';
      return {
        el: el, points: p,
        levels: (form ? [
          { name: '상', pts: hi, desc: '서론·본론·결론이 분명하고, 문단이 하나의 중심 생각으로 묶이며 맞춤법·문장 호응이 바르다.' },
          { name: '중', pts: mid, desc: '구성은 갖추었으나 문단 사이 연결이 약하거나 표현 오류가 몇 군데 있다.' },
          { name: '하', pts: lo, desc: '구성이 드러나지 않거나 표현 오류가 많아 뜻이 잘 전달되지 않는다.' }
        ] : [
          { name: '상', pts: hi, desc: josa(el, '을', '를') + ' 정확히 하고, 알맞은 근거나 예를 들어 구체적으로 썼다.' },
          { name: '중', pts: mid, desc: josa(el, '은', '는') + ' 했으나 근거가 부족하거나 일부 내용이 부정확하다.' },
          { name: '하', pts: lo, desc: josa(el, '과', '와') + ' 관련된 내용을 일부만 썼다.' }
        ]).filter(function (l, k, a) { return l.pts > 0 && (k === 0 || l.pts < a[k - 1].pts); }) // 배점이 작으면 수준을 줄인다
      };
    });
    var cond = type === '논술형'
      ? ['서론 · 본론 · 결론의 짜임을 갖출 것', '주장을 뒷받침하는 근거를 2가지 이상 들 것', '제시문(자료)의 내용을 1회 이상 인용할 것', length + '자 안팎(±10%)으로 쓸 것']
      : (easy ? ['까닭을 한 가지 이상 쓰기', length + '자 안팎으로 쓰기'] : ['평가 요소를 모두 포함할 것', '근거를 1가지 이상 들 것', length + '자 안팎으로 쓸 것']);
    var sample = rubric.filter(function (r) { return r.el !== '글의 구성과 표현'; }).map(function (r, i) {
      return '(' + (i + 1) + ') ' + r.el + ': [핵심 답] … 그 까닭은 [근거/사례] … 때문이다.';
    });
    if (type === '논술형') sample = ['[서론] 문제 상황과 나의 주장 제시'].concat(sample.map(function (s) { return '[본론] ' + s; }), ['[결론] 주장 요약과 실천·전망']);
    return {
      type: type, code: std.code, subject: std.subject || '', gb: std.gb || '', std: std.text, easy: easy,
      title: (std.subject ? std.subject + ' ' : '') + type + ' 평가 · ' + std.code,
      question: (type === '논술형' ? '다음 자료를 읽고, ' : '') + toCommand(std.text, easy),
      conditions: cond, points: points, length: length, rubric: rubric, sample: sample, draft: true
    };
  }

  function essayHTML(e) {
    var rows = e.rubric.map(function (r) {
      return r.levels.map(function (l, i) {
        return '<tr>' + (i ? '' : '<th rowspan="' + (r.levels.length + 1) + '">' + esc(r.el) + '<br><small>' + r.points + '점</small></th>') + '<td>' + l.name + '</td><td>' + esc(l.desc) + '</td><td>' + l.pts + '</td></tr>';
      }).join('') + '<tr><td>미흡</td><td>무응답이거나 평가 요소와 관계없는 내용</td><td>0</td></tr>';
    }).join('');
    return (e.draft ? '<span class="draft-tag">[초안]</span>' : '') + '<b>' + esc(e.title) + '</b>' +
      '<p class="note-s" style="margin:2px 0 0">성취기준 ' + esc(e.code) + ' ' + esc(e.std) + '</p>' +
      '<h3>문항 (' + e.points + '점)</h3><p>' + esc(e.question) + '</p>' +
      (e.type === '논술형' ? '<p class="note-s">[제시문] 수업에서 다룬 글·자료를 여기에 붙이세요.</p>' : '') +
      '<p><b>조건</b></p><ul>' + e.conditions.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
      '<h3>채점 기준표</h3><table><thead><tr><th>평가 요소</th><th>수준</th><th>채점 기준</th><th>점수</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h3>예시 답안 틀</h3><ol style="list-style:none;padding-left:0">' + e.sample.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<p class="note-s">채점 유의: 맞춤법은 "글의 구성과 표현" 요소에서만 감점합니다. 같은 오류는 한 번만 감점합니다.</p>';
  }

  function essayPrompt(e) {
    return ['너는 ' + (e.subject || '국어') + ' 교사의 평가 도우미야. 아래 [초안]을 다듬어 줘.',
      '- 성취기준: ' + e.code + ' ' + e.std + ' (코드와 원문은 바꾸지 말 것)',
      '- 유형: ' + e.type + ', 배점 ' + e.points + '점, ' + e.length + '자 안팎',
      e.easy ? '- 학년군 ' + e.gb + ': 쉬운 우리말, 한 문장은 짧게' : '- 학년군 ' + e.gb,
      '- 해 줄 일: ① 문항에 맞는 짧은 제시문(저작권 없는 자작 글) ② 채점 기준표의 수준별 기준을 관찰 가능한 행동으로 구체화 ③ 상·중·하 예시 답안 각 1개',
      '- 학생 이름·실제 개인 정보는 쓰지 말 것. 결과 맨 앞에 [초안]을 붙일 것.',
      '', '[현재 초안]', '문항: ' + e.question, '조건: ' + e.conditions.join(' / '),
      '채점 요소: ' + e.rubric.map(function (r) { return r.el + '(' + r.points + '점)'; }).join(', ')].join('\n');
  }

  // ---------- 2028 수능 작전 보드 ----------
  // 2028학년도 수능: 2027-11-18(목). 국어는 선택과목 없이 화법과 언어 · 독서와 작문 · 문학 공통.
  var EXAM = { date: '2027-11-18', name: '2028학년도 수능' };
  var MILESTONES = [
    { id: 'm3', name: '3월 전국연합학력평가', date: '2027-03-25', est: true },
    { id: 'm6', name: '6월 모의평가', date: '2027-06-03', est: true },
    { id: 'm9', name: '9월 모의평가', date: '2027-09-02', est: true },
    { id: 'csat', name: '2028학년도 수능', date: '2027-11-18', est: false }
  ];
  // 중학 국어·공통국어 영역 번호: 01 듣기·말하기 02 읽기 03 쓰기 04 문법 05 문학 06 매체
  var LANES = [
    { id: 'hwa', name: '화법과 언어', file: 'sec/high_화법과_언어.json', from: ['01', '04'], tone: 'pool' },
    { id: 'dok', name: '독서와 작문', file: 'sec/high_독서와_작문.json', from: ['02', '03'], tone: 'oak' },
    { id: 'mun', name: '문학', file: 'sec/high_문학.json', from: ['05'], tone: 'ember' }
  ];
  function dayNum(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; }
  // 한국 날짜 기준 D-day (now: Date)
  function dday(target, now) {
    var k = new Date((now || new Date()).getTime() + 9 * 36e5); // KST
    var today = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) / 864e5;
    return Math.round(dayNum(target) - today);
  }
  function ddLabel(n) { return n > 0 ? 'D-' + n : n === 0 ? 'D-DAY' : 'D+' + (-n); }
  // mid/c1/c2/elect: 성취기준 배열 → 갈래별 3단계
  function buildLanes(mid, c1, c2, electives) {
    var common = (c1 || []).concat(c2 || []);
    return LANES.map(function (L) {
      var re9 = new RegExp('^\\[9국(' + L.from.join('|') + ')-'), re10 = new RegExp('^\\[10공국[12]-(' + L.from.join('|') + ')-');
      return {
        id: L.id, name: L.name, tone: L.tone,
        steps: [
          { name: '중학 국어', items: (mid || []).filter(function (s) { return re9.test(s.code); }) },
          { name: '공통국어 1·2', items: common.filter(function (s) { return re10.test(s.code); }) },
          { name: L.name + ' (수능)', items: (electives && electives[L.id]) || [] }
        ]
      };
    });
  }
  function laneProgress(lane, done) {
    var all = 0, ok = 0;
    lane.steps.forEach(function (st) { st.items.forEach(function (s) { all++; if (done[s.code]) ok++; }); });
    return { all: all, done: ok, pct: all ? Math.round(ok / all * 100) : 0 };
  }

  var API = { josa: josa, toCommand: toCommand, toNoun: toNoun, splitElements: splitElements, makeEssay: makeEssay, essayHTML: essayHTML, essayPrompt: essayPrompt, EXAM: EXAM, MILESTONES: MILESTONES, LANES: LANES, dday: dday, ddLabel: ddLabel, buildLanes: buildLanes, laneProgress: laneProgress };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnAssess = API;
  if (typeof document === 'undefined' || !document.getElementById('assessApp')) return;

  // ================= 화면 =================
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'onieum-assess', BASE = '../data/standards/';
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  S.drafts = S.drafts || []; S.done = S.done || {}; S.dates = S.dates || {}; S.todo = S.todo || [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 1800); }
  var cache = {};
  function getJSON(u) { if (cache[u]) return Promise.resolve(cache[u]); return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { return (cache[u] = d); }); }
  function encFile(f) { return f.split('/').map(encodeURIComponent).join('/'); }

  // ----- ① 서논술형 -----
  var SS = root.OnStdSearch, recs = null, pick = null, cur = null;
  function loadRecs() {
    if (recs) return Promise.resolve(recs);
    return Promise.all([getJSON(BASE + 'search.json'), getJSON(BASE + 'index.json')]).then(function (r) { recs = SS.fromIndex(r[0], r[1]); return recs; });
  }
  function runSearch() {
    var q = $('stdQ').value.trim();
    if (!q) { $('stdList').innerHTML = '<li class="note-s">낱말이나 코드로 찾아요. 예: 논증, 9국03, 비판적</li>'; return; }
    $('stdList').innerHTML = '<li class="note-s">찾는 중…</li>';
    loadRecs().then(function () {
      var r = SS.searchStandards(recs, { query: q, level: $('stdLevel').value, limit: 30 });
      $('stdList').innerHTML = r.results.map(function (s, i) {
        return '<li><button class="btn-s" style="text-align:left;width:100%" data-pick="' + i + '"><b>' + esc(s.code) + '</b> <small class="muted">' + esc(s.levelKo + ' ' + s.subject + ' · ' + s.gb) + '</small><br><span style="font-size:13px">' + esc(s.text) + '</span></button></li>';
      }).join('') || '<li class="note-s">맞는 성취기준이 없어요.</li>';
      $('stdList')._res = r.results;
    }).catch(function () { $('stdList').innerHTML = '<li class="note-s">색인을 불러오지 못했어요. 웹 서버에서 열어 주세요.</li>'; });
  }
  var qt = null;
  $('stdQ').addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(runSearch, 250); });
  $('stdLevel').addEventListener('change', runSearch);
  $('stdList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]'); if (!b) return;
    pick = $('stdList')._res[+b.dataset.pick];
    $('picked').innerHTML = '<b>' + esc(pick.code) + '</b> ' + esc(pick.text) + ' <small class="muted">' + esc(pick.subject + ' · ' + pick.gb) + '</small>';
    make();
  });
  $('eType').addEventListener('change', function () { $('eLen').value = this.value === '논술형' ? 800 : 300; $('ePts').value = this.value === '논술형' ? 20 : 10; if (pick) make(); });
  $('ePts').addEventListener('change', function () { if (pick) make(); });
  $('eLen').addEventListener('change', function () { if (pick) make(); });
  function make() {
    cur = makeEssay(pick, { type: $('eType').value, points: $('ePts').value, length: $('eLen').value });
    cur.id = 'e' + Date.now(); cur.html = essayHTML(cur);
    showDoc();
  }
  function showDoc() {
    $('essayDoc').innerHTML = cur ? cur.html : '<p class="muted">왼쪽에서 성취기준을 고르면 문항 · 채점 기준표 · 예시 답안 틀이 만들어져요. 만든 뒤에는 이 칸을 눌러 바로 고칠 수 있어요.</p>';
    $('essayDoc').contentEditable = cur ? 'true' : 'false';
    $('essayBar').hidden = !cur;
    if (cur) $('confirmBtn').textContent = cur.draft ? '선생님 확정' : '확정됨';
  }
  $('essayDoc').addEventListener('input', function () { if (cur) cur.html = this.innerHTML; });
  $('confirmBtn').addEventListener('click', function () {
    if (!cur) return; cur.draft = !cur.draft;
    var d = document.createElement('div'); d.innerHTML = cur.html; var tag = d.querySelector('.draft-tag');
    if (!cur.draft && tag) tag.remove(); if (cur.draft && !tag) d.insertAdjacentHTML('afterbegin', '<span class="draft-tag">[초안]</span>');
    cur.html = d.innerHTML; showDoc(); toast(cur.draft ? '다시 [초안]으로 돌렸어요' : '확정했어요. 저장을 누르면 남아요');
  });
  $('saveBtn').addEventListener('click', function () {
    if (!cur) return; var i = S.drafts.findIndex(function (d) { return d.id === cur.id; });
    var rec = { id: cur.id, title: cur.title, draft: cur.draft, html: cur.html, saved: new Date().toISOString().slice(0, 10), e: cur };
    if (i > -1) S.drafts[i] = rec; else S.drafts.unshift(rec);
    S.drafts = S.drafts.slice(0, 40); save(); renderDrafts(); toast('이 기기에 저장했어요');
  });
  $('printBtn').addEventListener('click', function () { window.print(); });
  $('copyBtn').addEventListener('click', function () { copy($('essayDoc').innerText, '문항을 복사했어요'); });
  $('promptBtn').addEventListener('click', function () { if (cur) copy(essayPrompt(cur), '프롬프트를 복사했어요. Claude·Gemini에 붙여 넣으세요'); });
  function copy(t, m) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast(m); }, function () { window.prompt('복사해서 쓰세요', t); }); }
  function renderDrafts() {
    $('draftList').innerHTML = S.drafts.map(function (d, i) {
      return '<li><button class="btn-s" data-open="' + i + '" style="flex:1;text-align:left">' + (d.draft ? '<span class="draft-tag">초안</span>' : '<span class="chip-s garden">확정</span>') + esc(d.title) + ' <small class="muted">' + esc(d.saved) + '</small></button><button class="btn-s" data-del="' + i + '" aria-label="지우기">×</button></li>';
    }).join('') || '<li class="note-s">저장한 문항이 아직 없어요.</li>';
  }
  $('draftList').addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
    if (o) { var r = S.drafts[+o.dataset.open]; cur = Object.assign({}, r.e, { id: r.id, draft: r.draft, html: r.html }); showDoc(); }
    if (d && window.confirm('이 문항을 지울까요?')) { S.drafts.splice(+d.dataset.del, 1); save(); renderDrafts(); }
  });

  // ----- ② 2028 수능 작전 보드 -----
  var lanes = null;
  function msDate(m) { return S.dates[m.id] || m.date; }
  function renderBoard() {
    var now = new Date(), d = dday(EXAM.date, now);
    $('ddBig').textContent = ddLabel(d);
    $('msList').innerHTML = MILESTONES.map(function (m) {
      var dt = msDate(m), n = dday(dt, now);
      return '<li><span class="chip-s ' + (n < 0 ? 'garden' : 'ember') + '">' + ddLabel(n) + '</span><span class="sp">' + esc(m.name) + (m.est && !S.dates[m.id] ? ' <small class="muted">(예상 날짜 · 공고 뒤 고치기)</small>' : '') + '</span>' +
        '<input type="date" value="' + esc(dt) + '" data-ms="' + m.id + '" aria-label="' + esc(m.name) + ' 날짜" style="font:12px var(--font-sans);border:1px solid var(--line);border-radius:8px;background:var(--paper);color:var(--ink);padding:2px 4px"></li>';
    }).join('');
    if (!lanes) return;
    var tot = { all: 0, done: 0 };
    $('lanes').innerHTML = lanes.map(function (L) {
      var p = laneProgress(L, S.done); tot.all += p.all; tot.done += p.done;
      return '<section class="card-s" style="border-top:5px solid var(--' + L.tone + ')"><h3>' + esc(L.name) + ' <small class="muted">' + p.done + '/' + p.all + ' · ' + p.pct + '%</small></h3><div class="prog"><i style="width:' + p.pct + '%;background:var(--' + L.tone + ')"></i></div>' +
        '<div class="w-grid c3" style="margin-top:10px">' + L.steps.map(function (st, si) {
          return '<div><p class="note-s" style="margin:0 0 4px"><b>' + (si + 1) + '. ' + esc(st.name) + '</b> ' + (si < 2 ? '→' : '') + '</p><ul class="mini-list">' + st.items.map(function (s) {
            return '<li><label style="display:flex;gap:6px;align-items:flex-start;font-size:12px;line-height:1.5;cursor:pointer"><input type="checkbox" data-std="' + esc(s.code) + '"' + (S.done[s.code] ? ' checked' : '') + '><span><b>' + esc(s.code) + '</b> ' + esc(s.text) + '</span></label></li>';
          }).join('') + '</ul></div>';
        }).join('') + '</div></section>';
    }).join('');
    var pct = tot.all ? Math.round(tot.done / tot.all * 100) : 0;
    $('totPct').textContent = pct + '%'; $('totBar').style.width = pct + '%';
    $('todoList').innerHTML = S.todo.map(function (t, i) {
      return '<li><input type="checkbox" data-todo="' + i + '"' + (t.ok ? ' checked' : '') + ' aria-label="완료"><span class="sp"' + (t.ok ? ' style="text-decoration:line-through;opacity:.6"' : '') + '><small class="chip-s">' + esc(t.m) + '</small> ' + esc(t.t) + '</span><button class="btn-s" data-tdel="' + i + '" aria-label="지우기">×</button></li>';
    }).join('') || '<li class="note-s">예: "6월 모평 전 문학 개념어 정리"</li>';
  }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.std) { if (t.checked) S.done[t.dataset.std] = 1; else delete S.done[t.dataset.std]; save(); renderBoard(); }
    if (t.dataset.ms) { if (t.value) S.dates[t.dataset.ms] = t.value; save(); renderBoard(); }
    if (t.dataset.todo) { S.todo[+t.dataset.todo].ok = t.checked; save(); renderBoard(); }
  });
  $('todoList').addEventListener('click', function (e) { var b = e.target.closest('[data-tdel]'); if (b) { S.todo.splice(+b.dataset.tdel, 1); save(); renderBoard(); } });
  $('todoForm').addEventListener('submit', function (e) {
    e.preventDefault(); var t = $('todoT').value.trim(); if (!t) return;
    S.todo.push({ m: $('todoM').value, t: t, ok: false }); $('todoT').value = ''; save(); renderBoard();
  });
  (function () {
    var opts = [], d = new Date(); for (var i = 0; i < 13; i++) { var y = d.getFullYear(), m = d.getMonth() + 1 + i; y += Math.floor((m - 1) / 12); m = (m - 1) % 12 + 1; opts.push(y + '.' + (m < 10 ? '0' : '') + m); }
    $('todoM').innerHTML = opts.map(function (o) { return '<option>' + o + '</option>'; }).join('');
  })();
  function loadLanes() {
    if (lanes) return;
    var files = ['sec/middle_국어.json', 'sec/high_공통국어1.json', 'sec/high_공통국어2.json'].concat(LANES.map(function (L) { return L.file; }));
    Promise.all(files.map(function (f) { return getJSON(BASE + encFile(f)); })).then(function (r) {
      var el = {}; LANES.forEach(function (L, i) { el[L.id] = r[3 + i].standards; });
      lanes = buildLanes(r[0].standards, r[1].standards, r[2].standards, el); renderBoard();
    }).catch(function () { $('lanes').innerHTML = '<p class="note-s">성취기준 파일을 불러오지 못했어요. 웹 서버에서 열어 주세요.</p>'; });
  }
  document.addEventListener('wtab', function (e) { if (e.detail === 'board') loadLanes(); });
  $('resetBoard').addEventListener('click', function () { if (window.confirm('체크한 성취기준을 모두 지울까요?')) { S.done = {}; save(); renderBoard(); } });

  // ?std=코드 로 들어오면 바로 문항 만들기 (교실·사물함에서 연결)
  var qs = new URLSearchParams(location.search), sc = qs.get('std');
  if (sc) { $('stdQ').value = sc.replace(/[\[\]]/g, ''); loadRecs().then(function () { var r = SS.searchStandards(recs, { query: sc, limit: 5 }); var hit = r.results.filter(function (x) { return x.code === sc || x.code === '[' + sc.replace(/[\[\]]/g, '') + ']'; })[0] || r.results[0]; runSearch(); if (hit) { pick = hit; $('picked').innerHTML = '<b>' + esc(pick.code) + '</b> ' + esc(pick.text); make(); } }); }
  renderDrafts(); showDoc(); renderBoard();
})(typeof window !== 'undefined' ? window : this);
