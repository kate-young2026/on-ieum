// 온-이음 · 가족방 관심사 놀이 방 (예시 3개): A 공룡 탐험대 · B 우주 관측소 · C 동물 카드
// 아이 이름·사진을 받지 않고, 기록은 이 기기(localStorage)에만 남는다.
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function pickN(r, arr, n) { var a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; }

  // A. 공룡 크기 비교 — 몸길이는 어림값(m), 쉬운 정수로
  var DINOS = [
    { id: 'trex', name: '티라노사우루스', len: 12, food: '고기', fact: '이빨이 바나나만큼 컸어요.' },
    { id: 'brachio', name: '브라키오사우루스', len: 22, food: '풀', fact: '목을 들면 4층 건물 높이였어요.' },
    { id: 'tricera', name: '트리케라톱스', len: 9, food: '풀', fact: '뿔이 세 개 있었어요.' },
    { id: 'stego', name: '스테고사우루스', len: 9, food: '풀', fact: '등에 큰 골판이 줄지어 있었어요.' },
    { id: 'velo', name: '벨로키랍토르', len: 2, food: '고기', fact: '칠면조만 한 크기였어요.' },
    { id: 'ankylo', name: '안킬로사우루스', len: 7, food: '풀', fact: '꼬리 끝에 곤봉이 있었어요.' },
    { id: 'para', name: '파라사우롤로푸스', len: 10, food: '풀', fact: '머리 볏으로 소리를 냈다고 해요.' }
  ];
  function dinoQuestion(seed) {
    var r = rng(seed), two = pickN(r, DINOS, 2);
    if (two[0].len === two[1].len) two[1] = DINOS[4];
    var big = two[0].len > two[1].len ? two[0] : two[1], small = big === two[0] ? two[1] : two[0];
    var kind = Math.floor(r() * 2);
    if (kind === 0) return { a: big, b: small, q: big.name + '(' + big.len + 'm)는 ' + small.name + '(' + small.len + 'm)보다 몇 m 더 길까요?', answer: big.len - small.len };
    var times = Math.floor(big.len / small.len);
    return { a: big, b: small, q: small.name + '(' + small.len + 'm)를 한 줄로 몇 마리 세우면 ' + big.name + '(' + big.len + 'm) 길이를 넘지 않고 가장 가까울까요?', answer: times };
  }

  // B. 달 모양 — 기준 삭(2000-01-06 18:14 UTC)에서 삭망월 29.530588853일
  var SYN = 29.530588853, NEW0 = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
  var PHASES = ['새달(삭)', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐달'];
  function moonAge(date) { var a = (date.getTime() / 864e5 - NEW0) % SYN; return a < 0 ? a + SYN : a; }
  function moonPhase(date) { var a = moonAge(date), i = Math.floor((a / SYN) * 8 + 0.5) % 8; return { age: Math.round(a * 10) / 10, idx: i, name: PHASES[i], lit: Math.round((1 - Math.cos(2 * Math.PI * a / SYN)) / 2 * 100) }; }
  // 달 그림(SVG): 밝은 부분
  function moonSVG(age, size) {
    size = size || 64; var R = size / 2 - 2, c = size / 2, f = a2frac(age), waxing = age < SYN / 2;
    var k = Math.cos(2 * Math.PI * f) * R; // 명암 경계 타원 가로 반지름
    var sweepOuter = waxing ? 1 : 0;
    var d = 'M' + c + ',' + (c - R) + ' A' + R + ',' + R + ' 0 0,' + sweepOuter + ' ' + c + ',' + (c + R) + ' A' + Math.abs(k) + ',' + R + ' 0 0,' + (k > 0 ? 1 - sweepOuter : sweepOuter) + ' ' + c + ',' + (c - R);
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" aria-hidden="true"><circle cx="' + c + '" cy="' + c + '" r="' + R + '" fill="#2b2f3a"/><path d="' + d + '" fill="#F5E9B8"/></svg>';
  }
  function a2frac(age) { return age / SYN; }

  // C. 동물 카드 덧셈 — 다리 수
  var ANIMALS = [
    { id: 'dog', name: '강아지', emoji: '🐶', legs: 4 }, { id: 'hen', name: '닭', emoji: '🐔', legs: 2 }, { id: 'spider', name: '거미', emoji: '🕷️', legs: 8 },
    { id: 'ant', name: '개미', emoji: '🐜', legs: 6 }, { id: 'duck', name: '오리', emoji: '🦆', legs: 2 }, { id: 'cat', name: '고양이', emoji: '🐱', legs: 4 },
    { id: 'octo', name: '문어', emoji: '🐙', legs: 8 }, { id: 'snake', name: '뱀', emoji: '🐍', legs: 0 }, { id: 'bee', name: '꿀벌', emoji: '🐝', legs: 6 }, { id: 'frog', name: '개구리', emoji: '🐸', legs: 4 }
  ];
  function cardQuestion(seed) { var r = rng(seed), two = pickN(r, ANIMALS, 2); return { cards: two, q: two[0].name + ' 다리 ' + two[0].legs + '개와 ' + two[1].name + ' 다리 ' + two[1].legs + '개를 더하면 모두 몇 개일까요?', answer: two[0].legs + two[1].legs }; }

  var API = { rng: rng, DINOS: DINOS, dinoQuestion: dinoQuestion, PHASES: PHASES, SYN: SYN, moonAge: moonAge, moonPhase: moonPhase, moonSVG: moonSVG, ANIMALS: ANIMALS, cardQuestion: cardQuestion };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnPlay = API;
  if (typeof document === 'undefined' || !document.getElementById('playApp')) return;

  // ================= 화면 =================
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'onieum-play';
  var S = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  S.dex = S.dex || {}; S.moon = S.moon || []; S.cards = S.cards || {}; S.stars = S.stars || []; S.seed = S.seed || 1;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 1800); }
  function seed() { S.seed = (S.seed * 7 + 13) % 100003; save(); return S.seed; }

  // A
  var dq = null;
  function newDino() { dq = dinoQuestion(seed()); $('dinoQ').textContent = dq.q; $('dinoA').value = ''; drawBars(); }
  function drawBars() {
    var max = 22;
    $('dinoBars').innerHTML = [dq.a, dq.b].map(function (d) { return '<div style="margin:4px 0"><small>' + esc(d.name) + ' · ' + d.len + 'm</small><div style="height:14px;border-radius:7px;background:var(--garden);width:' + (d.len / max * 100) + '%"></div></div>'; }).join('') +
      '<div style="margin:4px 0"><small>비교: 시내버스 · 약 11m</small><div style="height:8px;border-radius:4px;background:var(--line);width:' + (11 / max * 100) + '%"></div></div>';
  }
  function renderDex() {
    var n = Object.keys(S.dex).length;
    $('dexInfo').textContent = '나만의 도감 ' + n + ' / ' + DINOS.length;
    $('dex').innerHTML = DINOS.map(function (d) { var got = S.dex[d.id]; return '<div class="card-s" style="margin:0;padding:10px;opacity:' + (got ? 1 : .45) + '"><b>' + (got ? esc(d.name) : '???') + '</b><p class="note-s" style="margin:2px 0 0">' + (got ? d.len + 'm · ' + d.food + ' · ' + esc(d.fact) : '문제를 맞히면 열려요') + '</p></div>'; }).join('');
  }
  $('dinoForm').addEventListener('submit', function (e) {
    e.preventDefault(); if (+$('dinoA').value === dq.answer) { var nw = !S.dex[dq.a.id] ? dq.a : !S.dex[dq.b.id] ? dq.b : null; if (nw) S.dex[nw.id] = 1; save(); toast(nw ? '정답! 도감에 ' + nw.name + ' 카드가 생겼어요' : '정답!'); renderDex(); newDino(); }
    else toast('다시 생각해 볼까요? 막대 길이를 비교해 보세요');
  });
  $('dinoNext').addEventListener('click', newDino);

  // B
  function renderMoon() {
    var now = new Date(), p = moonPhase(now);
    $('moonToday').innerHTML = moonSVG(moonAge(now), 72) + '<div><b>오늘 계산한 달: ' + p.name + '</b><p class="note-s" style="margin:2px 0">월령 ' + p.age + '일 · 밝은 부분 약 ' + p.lit + '%</p></div>';
    $('moonPick').innerHTML = PHASES.map(function (n, i) { return '<button class="btn-s" data-ph="' + i + '" title="' + n + '">' + moonSVG(i * SYN / 8 + 0.01, 30) + '<br><small>' + n + '</small></button>'; }).join('');
    $('moonLog').innerHTML = S.moon.slice(-14).reverse().map(function (m) { var real = moonPhase(new Date(m.d + 'T21:00:00+09:00')); return '<li><span class="sp">' + esc(m.d) + ' · 본 모양 <b>' + esc(PHASES[m.ph]) + '</b></span>' + (Math.abs(m.ph - real.idx) % 7 <= 1 ? '<span class="chip-s garden">계산과 비슷해요</span>' : '<span class="chip-s ember">계산: ' + real.name + '</span>') + '</li>'; }).join('') || '<li class="note-s">오늘 밤 달을 보고 모양을 눌러 기록하세요.</li>';
  }
  $('moonPick').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ph]'); if (!b) return; var d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
    S.moon = S.moon.filter(function (m) { return m.d !== d; }); S.moon.push({ d: d, ph: +b.dataset.ph }); save(); renderMoon(); toast('오늘의 달을 기록했어요');
  });
  // 별자리 그리기: 점 찍기 → 차례로 이어짐
  var cv = $('starCv'), cx = cv.getContext('2d');
  function drawStars() {
    cx.fillStyle = '#141a2b'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.strokeStyle = 'rgba(245,233,184,.6)'; cx.lineWidth = 2; cx.beginPath();
    S.stars.forEach(function (p, i) { if (i && !p.br) cx.lineTo(p.x, p.y); else cx.moveTo(p.x, p.y); }); cx.stroke();
    S.stars.forEach(function (p) { cx.fillStyle = '#F5E9B8'; cx.beginPath(); cx.arc(p.x, p.y, 4, 0, 7); cx.fill(); });
  }
  cv.addEventListener('click', function (e) { var r = cv.getBoundingClientRect(); S.stars.push({ x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height, br: e.shiftKey || S._br }); S._br = false; save(); drawStars(); });
  $('starBreak').addEventListener('click', function () { S._br = true; toast('다음 별은 새 줄로 시작해요'); });
  $('starUndo').addEventListener('click', function () { S.stars.pop(); save(); drawStars(); });
  $('starClear').addEventListener('click', function () { S.stars = []; save(); drawStars(); });
  $('starSave').addEventListener('click', function () { var a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = '나의_별자리.png'; a.click(); });

  // C
  var cq = null;
  function newCard() {
    cq = cardQuestion(seed()); $('cardQ').textContent = cq.q; $('cardA').value = '';
    $('cardPair').innerHTML = cq.cards.map(function (c) { return '<div class="card-s" style="margin:0;text-align:center;min-width:110px"><div style="font-size:40px">' + c.emoji + '</div><b>' + esc(c.name) + '</b><p class="note-s" style="margin:0">다리 ' + c.legs + '개</p></div>'; }).join('<b style="align-self:center;font-size:24px">+</b>');
  }
  function renderBook() {
    var got = ANIMALS.filter(function (a) { return S.cards[a.id]; }), pages = Math.floor(got.length / 5);
    $('bookInfo').textContent = '모은 카드 ' + got.length + ' / ' + ANIMALS.length + ' · 열린 카드북 ' + pages + '쪽' + (got.length % 5 ? ' (다음 쪽까지 ' + (5 - got.length % 5) + '장)' : '');
    $('book').innerHTML = ANIMALS.map(function (a) { return '<span class="chip-s' + (S.cards[a.id] ? ' garden' : '') + '" style="font-size:14px">' + (S.cards[a.id] ? a.emoji + ' ' + esc(a.name) : '❔') + '</span>'; }).join('');
  }
  $('cardForm').addEventListener('submit', function (e) {
    e.preventDefault(); if (+$('cardA').value === cq.answer) { cq.cards.forEach(function (c) { S.cards[c.id] = 1; }); save(); toast('정답! 카드 두 장을 모았어요'); renderBook(); newCard(); }
    else toast('다리를 하나씩 세어 볼까요?');
  });
  $('cardNext').addEventListener('click', newCard);
  $('playReset').addEventListener('click', function () { if (window.confirm('도감·달 기록·별자리·카드를 모두 지울까요?')) { S = { dex: {}, moon: [], cards: {}, stars: [], seed: S.seed }; save(); renderDex(); renderMoon(); renderBook(); drawStars(); } });

  newDino(); renderDex(); renderMoon(); drawStars(); newCard(); renderBook();
})(typeof window !== 'undefined' ? window : this);
