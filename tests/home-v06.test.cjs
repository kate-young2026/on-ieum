// node tests/home-v06.test.cjs — v0.6: 거실(오늘 화면·승인함·수납장) · 저장 창구 · 휴대폰 설치(PWA)
const assert = require('assert');
const fs = require('fs');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const S = require('../js/store.js');

// 저장 창구: 백업 · 복원
const a = S.mem();
a.setItem('onieum-attic', JSON.stringify({ days: { '2026-12-07': { todo: ['보고서 마무리'], focus: 2 } } }));
a.setItem('onieum-timetable', JSON.stringify({ tables: [{ name: '예시' }] }));
a.setItem('onieum-album-pin', 'x'); a.setItem('onieum-lock-timetable', 'y'); a.setItem('onieum-theme', 'dark');
const all = S.exportAll({ at: 't' }, a), noFam = S.exportAll({ family: false }, a);
ok(all.app === 'onieum' && all.kind === 'backup' && all.data['onieum-timetable'] && all.data['onieum-theme'] === 'dark', '전체 백업');
ok(!noFam.data['onieum-timetable'] && noFam.data['onieum-attic'], '가족 기록 빼기');
ok(!Object.keys(all.data).some((k) => /album|lock/.test(k)), '사진·비밀번호는 백업에 없음');
const b = S.mem(); b.setItem('onieum-attic', '{"days":{}}');
let r = S.importAll(all, 'missing', b);
ok(r.done.indexOf('onieum-timetable') > -1 && r.skipped.indexOf('onieum-attic') > -1 && b.getItem('onieum-attic') === '{"days":{}}', '없는 방만 채우기');
r = S.importAll(all, 'replace', b); ok(JSON.parse(b.getItem('onieum-attic')).days['2026-12-07'].focus === 2, '덮어쓰기');
const evil = { app: 'onieum', kind: 'backup', data: { 'onieum-album-pin': '1', 'other-key': '1', 'onieum-assess': '{bad' } };
r = S.importAll(evil, 'replace', S.mem()); ok(r.done.length === 0 && r.skipped.length === 3, '모르는 열쇠·잠금·깨진 값은 건너뜀');
assert.throws(() => S.importAll({ app: 'x' }, 'replace', S.mem())); n++;
ok(S.usage(a).filter((u) => u.has).length === 3, '방별 사용량');

// 오늘 화면 모으기
const c = S.mem();
c.setItem('onieum-attic', JSON.stringify({ days: { '2026-12-07': { todo: ['A', 'B'], focus: 3, diary: '좋음' } } }));
c.setItem('onieum-assess', JSON.stringify({ todo: [{ m: '2026.12', t: '문학 개념어', ok: false }, { m: '2027.01', t: '다음 달', ok: false }, { m: '2026.11', t: '끝남', ok: true }], drafts: [{ title: '초안 문항', draft: true }, { title: '확정 문항', draft: false }], dates: { m3: '2027-01-01' } }));
c.setItem('onieum-library', JSON.stringify({ works: [{ title: '공개 후보', pub: true }, { title: '승인됨', pub: true, approved: '2026-12-01' }, { title: '비공개', pub: false }] }));
const T = S.today(new Date('2026-12-07T03:00:00Z'), c);
ok(T.date === '2026-12-07' && T.todo.map((x) => x.text).join() === 'A,B,문학 개념어', '처리할 일: 오늘 못 한 일 + 이번 달까지 할 일');
ok(T.approvals.map((x) => x.title).join() === '초안 문항,공개 후보', '승인함: 초안 · 승인 안 된 공개 후보');
ok(T.csat.left === 346 && T.next.name === '3월 전국연합학력평가' && T.next.date === '2027-01-01', 'D-day · 고친 날짜');
ok(T.counts.soon === 1 && T.focus === 3, '30일 안 일정 · 집중');
ok(S.today(new Date('2026-12-07T03:00:00Z'), S.mem()).counts.todo === 0, '빈 기기');

// 거실 화면
const lv = fs.readFileSync('rooms/living.html', 'utf8');
for (const id of ['picks', 'approvals', 'memos', 'cabinet', 'brief', 'ttToday', 'bkDown', 'bkFile', 'installBtn']) ok(lv.includes('id="' + id + '"'), '거실 #' + id);
ok(lv.indexOf('js/store.js') < lv.indexOf('js/living.js') && lv.indexOf('js/lock.js') < lv.indexOf('js/living.js'), '거실 스크립트 순서');
const lj = fs.readFileSync('js/living.js', 'utf8');
ok(/sessionStorage\.getItem\('onieum-lock-timetable'\)/.test(lj), '오늘 시간표는 잠금 연 창에서만');
for (const h of [...lj.matchAll(/\['([a-z.\/]+\.html)(?:#\w+)?', '/g)].map((m) => m[1])) ok(fs.existsSync(h.startsWith('../') ? h.slice(3) : 'rooms/' + h), '수납장 링크 ' + h);

// 휴대폰 설치(PWA)
const mf = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
ok(mf.display === 'standalone' && mf.start_url.startsWith('./') && mf.scope === './', '매니페스트 상대 주소(GitHub Pages 하위 경로)');
ok(mf.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable') && mf.icons.every((i) => fs.existsSync(i.src)), '아이콘 파일');
ok(mf.shortcuts.every((s) => fs.existsSync(s.url.replace(/^\.\//, '').split('#')[0])), '바로가기 파일');
const sw = fs.readFileSync('sw.js', 'utf8'), core = JSON.parse(/var CORE = (\[[^\]]*\])/.exec(sw)[1].replace(/'/g, '"'));
ok(core.every((f) => f === './' || fs.existsSync(f)), '서비스 워커 미리 저장 파일');
ok(/req\.method !== 'GET'/.test(sw) && /if \(!same && !font\) return/.test(sw), '다른 사이트 요청은 건드리지 않음');
const pages = ['index.html', 'dashboard.html', 'listen.html', 'v03.html', ...fs.readdirSync('rooms').filter((f) => f.endsWith('.html')).map((f) => 'rooms/' + f)];
for (const f of pages) { const h = fs.readFileSync(f, 'utf8'); ok(h.includes('manifest.webmanifest') && h.includes('js/pwa.js'), f + ' 설치 연결'); }
const idx = fs.readFileSync('index.html', 'utf8');
ok(idx.includes('id="zoomBtn"') && idx.includes('class="cab-home" href="rooms/living.html"') && !idx.includes('실시간으로 열립니다'), '집 화면: 크게 보기 · 거실 버튼 · 문구');
console.log('v0.6 home tests passed:', n);
