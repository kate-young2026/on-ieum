// node tests/lock.test.cjs — 방 잠금(서재 포트폴리오): 비밀번호 확인, 글자 그대로 적지 않음, 화면 연결
const assert = require('assert');
const fs = require('fs');
const crypto = require('crypto');
const L = require('../js/lock.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

for (const s of ['', 'abc', 'onieum-portfolio:1111', '서재'.repeat(40), 'x'.repeat(55), 'x'.repeat(64)]) ok(L.sha256(s) === crypto.createHash('sha256').update(s).digest('hex'), 'sha256 ' + s.length);
ok(L.check('portfolio', '1111'), '서재 비밀번호 1111');
ok(!L.check('portfolio', '1112') && !L.check('portfolio', '') && !L.check('portfolio', '11111'), '다른 비밀번호는 안 열림');
ok(!L.check('nope', '1111'), '없는 방');
const js = fs.readFileSync('js/lock.js', 'utf8');
ok(!/['"]1111['"]/.test(js), '비밀번호를 글자 그대로 적지 않음');

const html = fs.readFileSync('rooms/portfolio.html', 'utf8');
ok(/data-lock="portfolio"/.test(html) && /data-lock-app="pfApp"/.test(html), '서재에 잠금 화면');
ok(/<div class="r-app" id="pfApp" hidden>/.test(html), '열기 전에는 서재 화면을 숨김');
ok(html.indexOf('js/lock.js') > 0 && html.indexOf('js/lock.js') < html.indexOf('js/portfolio.js'), 'lock.js를 먼저 불러옴');
ok(/data-lock-close="portfolio"/.test(html), '잠그기 버튼');
console.log('lock tests passed:', n);
