// node tests/rooms-v05.test.cjs — v0.5 새 방: 평가실 · 글방 · 서재(독서·여행) · 가족 시간표 · 놀이 방 · 다락
const assert = require('assert');
const fs = require('fs');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// ---- 평가실 ----
const A = require('../js/assess.js');
ok(A.toCommand('글의 주장을 파악하고 근거의 타당성을 평가한다.') === '글의 주장을 파악하고 근거의 타당성을 평가하시오.', '한다 → 하시오');
ok(A.toCommand('자신의 경험을 바탕으로 글을 쓴다.') === '자신의 경험을 바탕으로 글을 쓰시오.', 'ㄴ다 → 시오');
ok(A.toCommand('작품을 읽는다') === '작품을 읽으시오.', '는다 → 으시오');
ok(/해 보세요\.$/.test(A.toCommand('그림을 보고 이야기한다.', true)), '쉬운 말');
ok(A.splitElements('글의 주장을 파악하고 근거의 타당성을 평가한다.').join('|') === '글의 주장을 파악하기|근거의 타당성을 평가하기', '평가 요소 나누기');
for (const type of ['서술형', '논술형']) for (const pts of [5, 10, 17, 20, 30]) {
  const e = A.makeEssay({ code: '[9국03-01]', text: '글의 주장을 파악하고 근거의 타당성을 평가한다.', gb: '7-9', subject: '국어' }, { type, points: pts });
  ok(e.rubric.reduce((a, r) => a + r.points, 0) === e.points, type + ' ' + pts + '점 배점 합');
  ok(e.rubric.every((r) => r.levels.length && r.levels[0].pts === r.points && r.levels.every((l, k, a) => l.pts > 0 && (!k || l.pts < a[k - 1].pts))), type + ' 수준별 점수 내림차순');
  ok(e.draft && A.essayHTML(e).includes('[초안]') && A.essayHTML(e).includes('[9국03-01]'), '초안 표시 · 코드');
}
ok(A.makeEssay({ code: '[x]', text: '<script>x</script>를 설명한다.' }, {}).question && !A.essayHTML(A.makeEssay({ code: '[x]', text: '<b>를 설명한다.' }, {})).includes('<b>를'), 'HTML 이스케이프');
ok(A.dday('2027-11-18', new Date('2026-12-07T03:00:00Z')) === 346 && A.ddLabel(0) === 'D-DAY' && A.ddLabel(-2) === 'D+2', 'D-day(한국 날짜)');
ok(A.EXAM.date === '2027-11-18' && A.MILESTONES.some((m) => m.id === 'csat' && !m.est), '2028 수능 날짜');
const rd = (f) => JSON.parse(fs.readFileSync('data/standards/' + f, 'utf8')).standards;
const el = {}; A.LANES.forEach((L) => { el[L.id] = rd(L.file); });
const lanes = A.buildLanes(rd('sec/middle_국어.json'), rd('sec/high_공통국어1.json'), rd('sec/high_공통국어2.json'), el);
ok(lanes.length === 3 && lanes.every((l) => l.steps.every((s) => s.items.length > 0)), '세 갈래 · 세 단계 모두 성취기준 있음');
ok(lanes[2].steps[0].items.every((s) => /^\[9국05-/.test(s.code)) && lanes[2].steps[1].items.every((s) => /^\[10공국[12]-05-/.test(s.code)), '문학 갈래 영역 번호');
ok(A.laneProgress(lanes[0], { [lanes[0].steps[0].items[0].code]: 1 }).done === 1, '진행률');

// ---- 글방 ----
const W = require('../js/writing.js');
const txt = '인공지능은 교육을 바꾸고 있다. 교사는 인공지능 도구로 수업을 설계한다. 학생은 인공지능과 대화하며 배운다. 날씨가 좋다. 인공지능 교육은 정책 지원이 필요하다.';
const s = W.summarize(txt);
ok(s.one && txt.includes(s.one), '1문장은 원문 문장');
ok(W.sentences(s.three).length === 3, '3문장');
ok(s.c100.length <= 100 && s.c100.length > 0, '100자 이내: ' + s.c100.length);
ok(W.summarize('가'.repeat(300) + '.').c100.length <= 100, '긴 한 문장도 100자로 자름');
ok(W.summarize('').one === '', '빈 글');
const gl = W.DEFAULT_GLOSSARY;
const chk = W.checkTranslation('한국개발연구원은 경제성장률을 2.1%로, 1,200개 기업을 조사했다.', 'KDI surveyed 1,200 firms; the economic growth rate is 2.1%.', gl);
ok(chk.glossaryMissing.map((h) => h.ko).join() === '한국개발연구원' && chk.numbersMissing.length === 0, '용어집 검수 · 숫자(쉼표) 검수');
ok(W.checkTranslation('2.1%', 'two point one', gl).numbersMissing[0] === '2.1', '숫자 누락');
const pr = W.translatePrompt('생산성이 올랐다.', gl, { part: '1/2' });
ok(pr.includes('생산성 → productivity') && !pr.includes('저출산 →') && pr.includes('part 1/2'), '지시문에 이 글의 용어만');
ok(W.parseCSV('한국어,English\n"교육부","Ministry of Education"\n성취기준\tachievement standards').length === 2, 'CSV · 탭 가져오기');
ok(W.parseCSV(W.toCSV(gl)).length === gl.length, 'CSV 왕복');
ok(W.chunk('a'.repeat(2500) + '\n\n' + 'b'.repeat(2500), 3000).length === 2 && W.chunk('x'.repeat(7000), 3000).length === 3, '조각 나누기');

// ---- 가족 시간표 ----
const T = require('../js/timetable.js');
const t = T.sample();
ok(t.entries.length > 5 && t.name === '예시 어린이', '예시 시간표');
ok(T.addEntries(t, { days: ['월'], row: 8, span: 1, title: 'x' }).ok === false, '겹치면 넣지 않음');
const before = t.entries.length, r = T.addEntries(t, { days: ['화', '목'], row: 11, span: 2, title: '수영' });
ok(r.ok && t.entries.length === before + 2, '여러 요일 한 번에');
ok(T.addEntries(t, { days: ['화'], row: 12, span: 1, title: 'y' }).clash[0] === '화', '여러 칸 일정과 겹침');
ok(T.updateEntry(t, 0, { title: '바둑 B' }).ok && t.entries[0].title === '바둑 B', '고치기');
const rows = T.textToRows(T.rowsToText(t.rows));
ok(JSON.stringify(rows) === JSON.stringify(t.rows), '행 글 왕복');
const t2 = JSON.parse(JSON.stringify(t)); T.remapRows(t2, rows.filter((x) => x.label !== '9시~9:40'));
ok(t2.entries.every((e) => t2.rows[e.row]) && t2.entries.find((e) => e.title === '태권도' && e.day === '월') && t2.rows[t2.entries.find((e) => e.title === '태권도').row].label === '17시', '행 바꿔도 일정 제자리');
const o = T.occupancy(t); ok(o['화'][11] > -1 && o['화'][12] === o['화'][11], '여러 칸 차지');
const blank = T.newTable({ template: 'low' }); blank.name = '가';
const fs1 = T.freeSlots([t, blank]); ok(fs1.length === 5 && !fs1[0].free.includes('17시') && fs1[1].free.includes('15시'), '모두 비는 시간');
ok(T.days(T.newTable({ weekend: '없음' })).length === 5 && T.days(T.newTable({})).length === 6, '주말 칸');
const ttHtml = fs.readFileSync('rooms/timetable.html', 'utf8');
ok(/data-lock="timetable"/.test(ttHtml) && /data-lock-app="ttApp"/.test(ttHtml) && ttHtml.indexOf('js/lock.js') < ttHtml.indexOf('js/timetable.js'), '시간표 잠금 화면');
const L = require('../js/lock.js');
ok(L.check('timetable', '1111') && !L.check('timetable', '1112'), '시간표 비밀번호 1111');
ok(!/['"]1111['"]/.test(fs.readFileSync('js/lock.js', 'utf8') + fs.readFileSync('js/timetable.js', 'utf8')), '비밀번호를 글자 그대로 적지 않음');

// ---- 놀이 방 ----
const P = require('../js/play.js');
for (let k = 1; k < 400; k++) { const q = P.dinoQuestion(k); ok(Number.isInteger(q.answer) && q.answer > 0 && q.a !== q.b, '공룡 문제 ' + k); }
for (let k = 1; k < 100; k++) { const q = P.cardQuestion(k); ok(q.answer === q.cards[0].legs + q.cards[1].legs && q.cards[0] !== q.cards[1], '카드 문제'); }
ok(P.moonPhase(new Date('2026-12-09T00:52:00Z')).idx === 0, '삭(2026-12-09)');
ok(P.moonPhase(new Date('2026-12-24T01:28:00Z')).name === '보름달', '보름(2026-12-24)');

// ---- 서재 ----
const B = require('../js/library.js');
const st = B.bookStats([{ title: 'a', status: 'done', date: '2026-03-02', rating: '4', tags: ['국어'] }, { title: 'b', status: 'done', date: '2026-03-20', rating: '5' }, { title: 'c', status: 'want' }, { title: 'd', status: 'done', date: '2025-01-01' }], 2026);
ok(st.done === 2 && st.months[2] === 2 && st.avg === 4.5 && st.tags['국어'] === 1, '독서 통계');
ok(B.booksToMarkdown([{ title: '책', author: '지은이', quote: '한 줄' }]).includes('## 책 — 지은이'), '마크다운');
const pg = B.publicPage([{ title: '공개', pub: true, link: 'javascript:alert(1)' }, { title: '비공개', pub: false }], {});
ok(pg.includes('공개') && !pg.includes('비공개') && !pg.includes('javascript:'), '공개 후보만 · 위험한 링크 제외');
const TR = JSON.parse(fs.readFileSync('data/travel.json', 'utf8'));
ok(TR.countries.length >= 10, '여행 나라 10개 이상');
for (const c of TR.countries) {
  ok(c.phrases.length === 10 && c.phrases.every((p) => p.length === 3 && p.every(Boolean)), c.name + ' 회화 10문장');
  ok(c.daily[0] < c.daily[1] && c.flight[0] < c.flight[1], c.name + ' 예산 범위');
  ok(c.cities.every((ct) => Object.keys(ct.spots).every((k) => TR.themes.some((t) => t[0] === k))), c.name + ' 주제 이름');
  for (const days of [1, 2, 4, 7, 14]) {
    const p = B.plan(c, days, ['book', 'food']);
    ok(p.plan.length === days && p.cities.reduce((a, x) => a + x.days, 0) === days, c.name + ' ' + days + '일 코스 일수');
  }
}
ok(B.plan(TR.countries[0], 4, ['book']).plan[0].items[0].theme === 'book', '고른 주제 먼저');

// ---- 다락 ----
const D = require('../js/attic.js');
ok(D.weekStart('2026-12-07') === '2026-12-07' && D.weekStart('2026-12-13') === '2026-12-07', '주 시작(월)');
const days = { '2026-12-07': { focus: 2, minutes: 50, done: ['a'], todo: ['b'], diary: '좋음' }, '2026-12-08': { focus: 1, minutes: 25 }, '2026-12-14': { focus: 9 } };
const ws = D.weekSummary(days, '2026-12-07'); ok(ws.focus === 3 && ws.minutes === 75 && ws.done === 1 && ws.diaries.length === 1, '주간 합계');
ok(D.carryOver(days, '2026-12-07') === 1 && days['2026-12-08'].todo[0] === 'b' && !days['2026-12-07'].todo.length, '내일로 미루기');
ok(D.fmtClock(25 * 60) === '25:00' && D.fmtClock(65) === '01:05', '시계');

// ---- 화면 연결 · 개인 정보 ----
const RAIL = ['living', 'writing', 'assess', 'library', 'timetable', 'play', 'attic'];
for (const f of fs.readdirSync('rooms').filter((x) => x.endsWith('.html'))) {
  const h = fs.readFileSync('rooms/' + f, 'utf8');
  ok(RAIL.every((r) => h.includes('href="' + r + '.html"')), f + ' 레일에 새 방');
  ok((h.match(/aria-current="page"/g) || []).length === 1, f + ' 현재 방 하나');
}
const plan = JSON.parse(fs.readFileSync('data/plan.json', 'utf8'));
for (const sp of plan.spaces) for (const f of sp.features) if (f.link && !/^https?:|^index\.html/.test(f.link)) ok(fs.existsSync(f.link.split(/[?#]/)[0]), '계획 링크 파일 있음: ' + f.link);
ok(plan.spaces.every((sp) => sp.features.every((f) => f.status !== 'plan' || /실시간 동기화/.test(f.name))), '계획한 기능 모두 만들어짐(실시간 동기화만 남음)');
const all = ['js/timetable.js', 'js/play.js', 'rooms/timetable.html', 'rooms/play.html', 'data/plan.json', 'index.html'].map((f) => fs.readFileSync(f, 'utf8')).join('');
ok(!/정예|예건|예봄|예서/.test(all), '실제 아이 이름이 저장소에 없음');
console.log('v0.5 rooms tests passed:', n);
