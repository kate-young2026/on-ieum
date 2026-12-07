// 온-이음 · 글방(작업실) — ① 보고서 영문 변환: 용어집을 고정한 번역 지시문 + 번역 검수 ② 설명글 요약: 1문장 · 3문장 · 100자
// 번역 자체는 AI(Claude 등)에 맡기고, 이 화면은 지시문을 만들고 결과를 검수한다. 글과 용어집은 이 기기에만 저장.
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var PARTICLES = ['으로써', '에서는', '에서', '으로', '에게', '까지', '부터', '보다', '처럼', '이라', '이며', '이고', '하는', '하고', '했다', '한다', '된다', '되는', '의', '을', '를', '이', '가', '은', '는', '와', '과', '로', '에', '도', '만'];
  var STOP = { '있다': 1, '없다': 1, '것이다': 1, '위해': 1, '대한': 1, '통해': 1, '따라': 1, '그리고': 1, '하지만': 1, '또한': 1, '이번': 1, '우리': 1, '이러한': 1, '그러나': 1 };
  function stem(w) { w = w.replace(/[^가-힣A-Za-z0-9]/g, ''); for (var i = 0; i < PARTICLES.length; i++) { var p = PARTICLES[i]; if (w.length > p.length + 1 && w.slice(-p.length) === p) return w.slice(0, -p.length); } return w; }
  function tokens(s) { return String(s).split(/\s+/).map(stem).filter(function (w) { return w.length >= 2 && !STOP[w]; }); }
  function sentences(text) {
    return String(text || '').replace(/\r/g, '').split(/\n+/).map(function (p) { return p.trim(); }).filter(Boolean)
      .reduce(function (a, p) { return a.concat(p.split(/(?<=[.!?。…])\s+(?=\S)/)); }, [])
      .map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 1; });
  }
  // 추출 요약: 자주 나오는 낱말을 많이 담은 문장 + 앞쪽 문장 가산
  function rank(text) {
    var ss = sentences(text), tf = {};
    ss.forEach(function (s) { tokens(s).forEach(function (w) { tf[w] = (tf[w] || 0) + 1; }); });
    return ss.map(function (s, i) {
      var tk = tokens(s), sc = 0; tk.forEach(function (w) { if (tf[w] > 1) sc += Math.log(1 + tf[w]); });
      sc = tk.length ? sc / Math.sqrt(tk.length) : 0;
      if (i === 0) sc *= 1.35; else if (i === 1) sc *= 1.1;
      if (s.length < 12) sc *= 0.5; if (/^(예를 들어|예컨대|한편)/.test(s)) sc *= 0.8;
      return { i: i, s: s, score: sc };
    });
  }
  function cut(s, n) { if (s.length <= n) return s; var c = s.slice(0, n - 1), k = c.lastIndexOf(' '); return (k > n * 0.6 ? c.slice(0, k) : c).replace(/[,，·\s]+$/, '') + '…'; }
  function summarize(text) {
    var r = rank(text); if (!r.length) return { one: '', three: '', c100: '', n: 0 };
    var by = r.slice().sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    var top3 = by.slice(0, 3).sort(function (a, b) { return a.i - b.i; });
    var c = '', order = by.slice().sort(function (a, b) { return b.score - a.score; });
    for (var k = 0; k < order.length; k++) { if (k && order[k].score <= 0 && c.length >= 60) break; var nx = c ? c + ' ' + order[k].s : order[k].s; if (nx.length <= 100) c = nx; else if (!c) { c = cut(order[k].s, 100); break; } }
    // 고른 문장들을 원래 순서로
    if (c && c.slice(-1) !== '…') { var picked = order.filter(function (x) { return c.indexOf(x.s) > -1; }).sort(function (a, b) { return a.i - b.i; }); c = picked.map(function (x) { return x.s; }).join(' '); }
    return { one: by[0].s, three: top3.map(function (x) { return x.s; }).join(' '), c100: c, n: r.length };
  }

  // ---------- 용어집 ----------
  var DEFAULT_GLOSSARY = [
    ['한국개발연구원', 'Korea Development Institute (KDI)'],
    ['경제성장률', 'economic growth rate'],
    ['잠재성장률', 'potential growth rate'],
    ['생산성', 'productivity'],
    ['저출산', 'low fertility'],
    ['고령화', 'population aging'],
    ['정책 제언', 'policy recommendations'],
    ['기획재정부', 'Ministry of Economy and Finance'],
    ['교육부', 'Ministry of Education'],
    ['성취기준', 'achievement standards'],
    ['교육과정', 'national curriculum'],
    ['디지털 전환', 'digital transformation']
  ].map(function (x) { return { ko: x[0], en: x[1] }; });
  function parseCSV(text) {
    return String(text || '').split(/\r?\n/).map(function (l) {
      var m = /^\s*"?([^",\t]+?)"?\s*[,\t]\s*"?(.+?)"?\s*$/.exec(l); return m ? { ko: m[1].trim(), en: m[2].trim() } : null;
    }).filter(function (x) { return x && x.ko && x.en && x.ko !== '한국어'; });
  }
  function toCSV(gl) { return '한국어,English\n' + gl.map(function (g) { return '"' + g.ko.replace(/"/g, '""') + '","' + g.en.replace(/"/g, '""') + '"'; }).join('\n'); }
  function glossaryHits(src, gl) {
    return gl.map(function (g) { var n = String(src).split(g.ko).length - 1; return { ko: g.ko, en: g.en, n: n }; }).filter(function (h) { return h.n > 0; });
  }
  // 긴 보고서는 문단 단위로 나눠 보낸다
  function chunk(text, max) {
    max = max || 3000; var paras = String(text || '').replace(/\r/g, '').split(/\n{2,}/), out = [], cur = '';
    paras.forEach(function (p) {
      if (p.length > max) { if (cur) { out.push(cur); cur = ''; } for (var i = 0; i < p.length; i += max) out.push(p.slice(i, i + max)); return; }
      if ((cur + '\n\n' + p).length > max && cur) { out.push(cur); cur = p; } else cur = cur ? cur + '\n\n' + p : p;
    });
    if (cur.trim()) out.push(cur);
    return out;
  }
  function translatePrompt(src, gl, o) {
    o = o || {}; var hits = glossaryHits(src, gl);
    return ['Translate the following Korean report into English for an international policy audience.',
      'Rules:',
      '1. Use the glossary EXACTLY. Do not paraphrase glossary terms.',
      '2. Keep every number, unit, date and table exactly as in the source. Keep table rows/columns as they are (Markdown table if the source is a table).',
      '3. Keep headings and numbering (Ⅰ, 1., 가., ①) in the same order; translate heading text only.',
      '4. Style: formal report English, ' + (o.spelling === 'uk' ? 'British' : 'American') + ' spelling, no added content, no omissions.',
      '5. If a sentence is ambiguous, translate literally and add [CHECK: reason] after it.',
      o.part ? '6. This is part ' + o.part + ' of a longer document; do not add an introduction or conclusion.' : null,
      '', 'Glossary (Korean → English):',
      (hits.length ? hits : gl).filter(function (g) { return g.ko && g.en; }).map(function (g) { return '- ' + g.ko + ' → ' + g.en; }).join('\n'),
      '', 'Source:', '"""', src, '"""'].filter(function (l) { return l !== null; }).join('\n');
  }
  function nums(s) { return (String(s).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(function (n) { return n.replace(/,/g, ''); }); }
  // 번역 검수: 용어집 준수 + 숫자 누락
  function checkTranslation(src, en, gl) {
    var low = String(en).toLowerCase(), enNums = nums(en);
    var miss = glossaryHits(src, gl).filter(function (h) { return low.indexOf(h.en.toLowerCase()) < 0; });
    var seen = {}, numMiss = [];
    nums(src).forEach(function (n) { if (seen[n]) return; seen[n] = 1; if (enNums.indexOf(n) < 0 && n.length > 0) numMiss.push(n); });
    var checks = (String(en).match(/\[CHECK:[^\]]*\]/g) || []);
    return { glossaryMissing: miss, numbersMissing: numMiss, checks: checks, ok: !miss.length && !numMiss.length };
  }

  var API = { sentences: sentences, summarize: summarize, cut: cut, DEFAULT_GLOSSARY: DEFAULT_GLOSSARY, parseCSV: parseCSV, toCSV: toCSV, glossaryHits: glossaryHits, chunk: chunk, translatePrompt: translatePrompt, checkTranslation: checkTranslation };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnWriting = API;
  if (typeof document === 'undefined' || !document.getElementById('writingApp')) return;

  // ================= 화면 =================
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'onieum-writing';
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  S.gl = S.gl || DEFAULT_GLOSSARY.slice(); S.src = S.src || ''; S.en = S.en || ''; S.sum = S.sum || '';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 1800); }
  function copy(t, m) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast(m); }, function () { window.prompt('복사해서 쓰세요', t); }); }

  // ----- 영문 변환 -----
  function renderGl() {
    var hits = glossaryHits(S.src, S.gl).reduce(function (o, h) { o[h.ko] = h.n; return o; }, {});
    $('glRows').innerHTML = S.gl.map(function (g, i) {
      return '<tr><td><input data-gl="' + i + '" data-k="ko" value="' + esc(g.ko) + '" aria-label="한국어"></td><td><input data-gl="' + i + '" data-k="en" value="' + esc(g.en) + '" aria-label="English"></td><td>' + (hits[g.ko] ? '<span class="chip-s garden">' + hits[g.ko] + '</span>' : '') + '</td><td><button class="btn-s" data-gldel="' + i + '" aria-label="지우기">×</button></td></tr>';
    }).join('');
    $('glInfo').textContent = '용어 ' + S.gl.length + '개 · 이 글에 나온 용어 ' + Object.keys(hits).length + '개';
  }
  function renderChunks() {
    var cs = S.src.trim() ? chunk(S.src, +$('chunkMax').value || 3000) : [];
    $('srcInfo').textContent = S.src.length.toLocaleString() + '자 · 보낼 조각 ' + cs.length + '개';
    $('chunks').innerHTML = cs.map(function (c, i) { return '<button class="btn-s' + (i ? '' : ' pri') + '" data-chunk="' + i + '">' + (cs.length > 1 ? (i + 1) + '/' + cs.length + ' ' : '') + '지시문 복사</button>'; }).join('');
    $('chunks')._cs = cs;
  }
  function renderCheck() {
    if (!S.en.trim() || !S.src.trim()) { $('checkOut').innerHTML = '<p class="note-s">AI가 돌려준 영문을 붙여 넣으면 용어집 준수와 숫자 누락을 검사해요.</p>'; return; }
    var r = checkTranslation(S.src, S.en, S.gl);
    $('checkOut').innerHTML = (r.ok ? '<p><span class="chip-s garden">통과</span> 용어집과 숫자가 모두 맞아요.</p>' : '') +
      (r.glossaryMissing.length ? '<p><b>용어집과 다른 곳 ' + r.glossaryMissing.length + '</b></p><ul class="mini-list">' + r.glossaryMissing.map(function (h) { return '<li><span class="chip-s ember">' + esc(h.ko) + '</span> → "' + esc(h.en) + '"이(가) 영문에 없어요</li>'; }).join('') + '</ul>' : '') +
      (r.numbersMissing.length ? '<p><b>영문에 없는 숫자 ' + r.numbersMissing.length + '</b> <small class="muted">(단위 환산·서수 표기면 괜찮아요)</small></p><p>' + r.numbersMissing.map(function (n) { return '<span class="chip-s lock">' + esc(n) + '</span>'; }).join('') + '</p>' : '') +
      (r.checks.length ? '<p><b>AI가 확인을 요청한 곳 ' + r.checks.length + '</b></p><ul>' + r.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '');
  }
  $('src').value = S.src; $('en').value = S.en;
  $('src').addEventListener('input', function () { S.src = this.value; save(); renderGl(); renderChunks(); renderCheck(); });
  $('en').addEventListener('input', function () { S.en = this.value; save(); renderCheck(); });
  $('chunkMax').addEventListener('change', renderChunks);
  $('chunks').addEventListener('click', function (e) {
    var b = e.target.closest('[data-chunk]'); if (!b) return; var cs = this._cs, i = +b.dataset.chunk;
    copy(translatePrompt(cs[i], S.gl, { spelling: $('spelling').value, part: cs.length > 1 ? (i + 1) + '/' + cs.length : '' }), '지시문을 복사했어요. Claude에 붙여 넣으세요');
  });
  $('glRows').addEventListener('input', function (e) { var t = e.target; if (t.dataset.gl) { S.gl[+t.dataset.gl][t.dataset.k] = t.value; save(); } });
  $('glRows').addEventListener('change', function () { renderGl(); renderCheck(); });
  $('glRows').addEventListener('click', function (e) { var b = e.target.closest('[data-gldel]'); if (b) { S.gl.splice(+b.dataset.gldel, 1); save(); renderGl(); renderCheck(); } });
  $('glAdd').addEventListener('click', function () { S.gl.push({ ko: '', en: '' }); renderGl(); var ins = $('glRows').querySelectorAll('input'); ins[ins.length - 2].focus(); });
  $('glExport').addEventListener('click', function () {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + toCSV(S.gl.filter(function (g) { return g.ko && g.en; }))], { type: 'text/csv' })); a.download = '용어집.csv'; a.click();
  });
  $('glImport').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function () { var add = parseCSV(String(rd.result).replace(/^﻿/, '')), have = {}; S.gl.forEach(function (g) { have[g.ko] = g; });
      add.forEach(function (g) { if (have[g.ko]) have[g.ko].en = g.en; else S.gl.push(g); }); save(); renderGl(); renderCheck(); toast('용어 ' + add.length + '개를 가져왔어요'); };
    rd.readAsText(f); this.value = '';
  });
  $('glReset').addEventListener('click', function () { if (window.confirm('예시 용어집으로 되돌릴까요?')) { S.gl = DEFAULT_GLOSSARY.map(function (g) { return { ko: g.ko, en: g.en }; }); save(); renderGl(); renderCheck(); } });

  // ----- 요약 -----
  function renderSum() {
    var r = summarize(S.sum);
    [['one', '1문장'], ['three', '3문장'], ['c100', '100자']].forEach(function (k) {
      $('s_' + k[0]).textContent = r[k[0]] || '—'; $('n_' + k[0]).textContent = (r[k[0]] || '').length + '자';
    });
    $('sumInfo').textContent = r.n ? '문장 ' + r.n + '개에서 골랐어요' : '';
  }
  $('sumSrc').value = S.sum;
  $('sumSrc').addEventListener('input', function () { S.sum = this.value; save(); renderSum(); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-copy]'); if (b) copy($(b.dataset.copy).textContent, '복사했어요'); });
  $('sumPrompt').addEventListener('click', function () {
    copy('다음 설명글을 세 가지 길이로 요약해 줘. 원문에 없는 내용은 더하지 말 것.\n1) 1문장 2) 3문장 3) 공백 포함 100자 이내\n아래 추출 요약 초안을 참고해 자연스럽게 다듬어 줘.\n\n[추출 초안]\n1문장: ' + $('s_one').textContent + '\n3문장: ' + $('s_three').textContent + '\n\n[원문]\n"""\n' + S.sum + '\n"""', 'AI용 요약 지시문을 복사했어요');
  });
  renderGl(); renderChunks(); renderCheck(); renderSum();
})(typeof window !== 'undefined' ? window : this);
