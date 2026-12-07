// v0.6.3 — 새 디자인 파일 받기(버전 표시·서비스 워커) · 거실 배치 · 중학생 시간표
const fs = require('fs'), path = require('path'), assert = require('assert');
process.chdir(path.join(__dirname, '..'));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const pages = ['index.html', 'dashboard.html', 'listen.html', 'v03.html', ...fs.readdirSync('rooms').filter((f) => f.endsWith('.html')).map((f) => 'rooms/' + f)];
const vers = new Set();
for (const f of pages) {
  const h = fs.readFileSync(f, 'utf8');
  const refs = [...h.matchAll(/(?:href|src)="((?:\.\.\/)?(?:styles\.css|css\/[\w.-]+\.css|js\/[\w./-]+\.js)[^"]*)"/g)].map((m) => m[1]);
  ok(refs.length > 0, f + ' 파일 있음');
  for (const r of refs) { const m = /\?v=([\w.-]+)$/.exec(r); ok(m, f + ' 버전 표시: ' + r); if (m) vers.add(m[1]); }
}
ok(vers.size === 1, '모든 페이지가 같은 버전: ' + [...vers]);
const sw = fs.readFileSync('sw.js', 'utf8');
ok(/cache: 'reload'/.test(sw) && /function networkFirst/.test(sw) && /ignoreSearch: true/.test(sw), '서비스 워커: 화면·디자인은 새로 받기, 없을 때만 저장본');
ok(!/var VERSION = 'onieum-v0\.6-[12]'/.test(sw), '서비스 워커 버전 올림');
// 거실 배치
const lv = fs.readFileSync('rooms/living.html', 'utf8');
const order = ['lv-today', 'todayCard', 'ttCard', 'apprCard', 'memoCard', 'lv-look', 'briefCard', 'cabCard', 'lv-device', 'syncCard', 'storeCard', 'installCard'].map((k) => lv.indexOf(k.startsWith('lv-') ? k + '"' : 'id="' + k + '"'));
ok(order.every((x) => x > 0), '거실 카드 모두 있음');
ok(order.every((x, i) => i === 0 || x > order[i - 1]), '거실 순서: 오늘 → 둘러보기 → 이 기기');
// 중학생 시간표
const T = require('../js/timetable.js');
ok(T.TEMPLATES.mid && T.TEMPLATES.mid.rows.filter((r) => r[1] === 'school').length === 7, '중학생 틀 7교시');
ok(T.TEMPLATES.mid.rows.some((r) => r[1] === 'lunch'), '점심');
const m = T.sampleMid();
ok(m.entries.length >= 10 && /예시/.test(m.name), '중학생 예시(가상)');
ok(fs.readFileSync('rooms/timetable.html', 'utf8').includes('<option value="mid">'), '틀 고르기에 중학생');
console.log('v0.6.3 tests passed:', n);
