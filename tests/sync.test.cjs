// 동기화(Supabase) — 순수 함수 + 설정 안전 + 모든 페이지 연결
const fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.join(__dirname, '..');
const S = require('../js/sync.js');
const Store = require('../js/store.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// hash
ok(S.hash('abc') === S.hash('abc'), 'hash 안정');
ok(S.hash('abc') !== S.hash('abd'), 'hash 구분');

// decide: 한쪽만 바뀌면 그쪽, 둘 다 바뀌면 충돌
const h = S.hash;
const keys = ['a', 'b', 'c', 'd', 'e', 'f'];
const local = { b: 'B2', c: 'C1', d: 'D2', f: 'F' };
const meta = { b: { h: h('B1'), at: 't1' }, c: { h: h('C1'), at: 't1' }, d: { h: h('D1'), at: 't1' }, f: { h: h('F'), at: 't1' } };
const remote = { c: { value: 'C2', updated_at: 't2' }, d: { value: 'D3', updated_at: 't2' }, e: { value: 'E', updated_at: 't2' }, f: { value: 'F', updated_at: 't1' } };
const d = S.decide(keys, local, meta, remote);
ok(JSON.stringify(d.push) === '["b"]', 'push b');
ok(JSON.stringify(d.pull) === '["c","e"]', 'pull c,e');
ok(JSON.stringify(d.conflict) === '["d"]', 'conflict d');
ok(JSON.stringify(d.same) === '["f"]', 'same f');

// syncKeys: 앨범·잠금 키는 절대 안 올라감, 가족 끄면 가족 방 제외
const all = S.syncKeys(Store.ROOMS, true), nofam = S.syncKeys(Store.ROOMS, false);
ok(all.length > 0, '키 있음');
ok(all.every(k => !/^onieum-(album|lock)/.test(k)), '앨범·잠금 제외');
ok(!nofam.includes('onieum-timetable') && all.includes('onieum-timetable'), '가족 끄기');
ok(all.every(k => /^onieum-[a-z-]+$/.test(k)), '키 모양이 DB check와 맞음');

// 설정: anon 공개 키만
const cfg = fs.readFileSync(path.join(R, 'js/sync-config.js'), 'utf8');
const keysIn = cfg.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g) || [];
keysIn.forEach(k => { const p = JSON.parse(Buffer.from(k.split('.')[1], 'base64').toString()); ok(p.role === 'anon', 'anon 키만: ' + p.role); });
ok(!/service_role|sb_secret_/.test(cfg.replace(/service_role 키는 절대/, '')), 'service_role 없음');
const allJs = fs.readdirSync(path.join(R, 'js')).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(R, 'js', f), 'utf8')).join('\n');
(allJs.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g) || []).forEach(k => { const p = JSON.parse(Buffer.from(k.split('.')[1], 'base64').toString()); ok(p.role === 'anon', 'js 안 JWT는 anon'); });

// schema: RLS 켜짐 + 4 정책
const sql = fs.readFileSync(path.join(R, 'supabase/schema.sql'), 'utf8');
ok(/enable row level security/.test(sql), 'RLS');
ok((sql.match(/create policy/g) || []).length === 4, '정책 4');
ok(/supabase_realtime/.test(sql), 'realtime');

// 모든 페이지: sync-config → sync → pwa 순서
const pages = ['index.html', 'dashboard.html', 'listen.html', 'v03.html'].concat(fs.readdirSync(path.join(R, 'rooms')).filter(f => f.endsWith('.html')).map(f => 'rooms/' + f));
pages.forEach(p => {
  if (!fs.existsSync(path.join(R, p))) return;
  const s = fs.readFileSync(path.join(R, p), 'utf8');
  const a = s.indexOf('sync-config.js'), b = s.indexOf('js/sync.js'), c = s.indexOf('pwa.js');
  ok(a > 0 && b > a && c > b, p + ' 스크립트 순서');
});
// 거실 동기화 카드
const lv = fs.readFileSync(path.join(R, 'rooms/living.html'), 'utf8');
['syncChip', 'syncStatus', 'syncLogin', 'sbEmail', 'syncOn', 'sbNow', 'sbOut', 'sbFamily'].forEach(id => ok(lv.includes('id="' + id + '"'), 'living #' + id));
ok(lv.indexOf('js/sync.js') < lv.indexOf('js/living.js'), 'living: sync.js 먼저');
ok(fs.existsSync(path.join(R, 'js/vendor/supabase.js')) && !/jsdelivr/.test(fs.readFileSync(path.join(R, 'js/sync.js'), 'utf8')), 'supabase-js 저장소에 포함');
console.log('sync tests ok', n);
