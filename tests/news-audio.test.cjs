// node tests/news-audio.test.cjs — 음성 합성이 없는 브라우저용 MP3 듣기
const assert = require('assert');
const V = require('../js/news-voice.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const news = { date: '2026-12-01', items: [{ cat: 'AI', title: 'a' }, { cat: 'EDU', title: 'b' }, { cat: 'AI', title: 'c' }] };
const man = { date: '2026-12-01', files: [{ i: -1, file: '00.mp3' }, { i: 0, file: '01.mp3' }, { i: 1, file: '02.mp3' }, { i: 2, file: '03.mp3' }, { i: -1, file: '04.mp3' }] };
const all = V.audioSeq(man, news, 'all', 'B/');
ok(all.length === 5 && all[0].src === 'B/00.mp3' && all[4].i === -1, '전체 순서');
const ai = V.audioSeq(man, news, 'AI', 'B/');
ok(ai.map((x) => x.src).join() === 'B/01.mp3,B/03.mp3,B/04.mp3', '분야별: 기사 + 끝인사');
ok(V.audioSeq(Object.assign({}, man, { date: '2026-11-30' }), news, 'all') === null, '날짜가 다르면 쓰지 않음');
ok(V.audioSeq(null, news, 'all') === null && V.audioSeq(man, news, 'IT') === null, '없으면 null');
ok(V.inApp('Mozilla/5.0 (Linux; Android 14; wv) NAVER(inapp; search; 2000; 12.10.3)'), '네이버 앱');
ok(V.inApp('Mozilla/5.0 (Linux; Android 13) KAKAOTALK 10.4.2'), '카카오톡');
ok(!V.inApp('Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36'), '크롬은 아님');
ok(V.chromeIntent('https://kate-young2026.github.io/on-ieum/listen.html?play=1') === 'intent://kate-young2026.github.io/on-ieum/listen.html?play=1#Intent;scheme=https;package=com.android.chrome;end', '크롬 intent');
const seq = V.script(news, 'all');
ok(seq.length === man.files.length, '대본 구간 수 = 음성 파일 수');
console.log('news-audio tests passed:', n);
