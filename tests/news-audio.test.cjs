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
ok(V.script({ date: '2026-12-01', items: [] }, 'all')[0].text.startsWith('12월 1일 '), '월이 바뀌는 날 인사말 날짜');
ok(V.script({ date: '2026-11-30', items: [] }, 'all')[0].text.startsWith('11월 30일 '), '보통 날 인사말 날짜');
console.log('news-audio tests passed:', n);
// 모바일 음성 합성 대응: 짧게 나누기, 멈춤 → 같은 조각부터 이어 읽기, 자동 재생 무시(아이폰) 감지
{
  const long = '가나다라마 바사아자차, '.repeat(30) + '끝.';
  const cs = V.chunks('첫 문장입니다. ' + long);
  assert.ok(cs.every((c) => c.length <= 90) && cs.join(' ').replace(/\s+/g, '') === ('첫 문장입니다. ' + long).replace(/\s+/g, ''), '90자 이하로 나누고 글자는 그대로');
  const spoken = [];
  let ignore = false;
  global.window = undefined;
  const synth = { speaking: false, pending: false, paused: false, q: null,
    speak(u) { if (ignore) return; this.speaking = true; spoken.push(u.text); this.q = u; setTimeout(() => { if (u.onstart) u.onstart(); }, 1); },
    cancel() { const u = this.q; this.q = null; this.speaking = false; if (u && u.onerror) u.onerror({ error: 'interrupted' }); }, resume() {}, getVoices() { return [{ lang: 'ko-KR', name: 'Yuna' }]; } };
  globalThis.speechSynthesis = synth; globalThis.SpeechSynthesisUtterance = function (t) { this.text = t; };
  const fin = () => { const u = synth.q; synth.q = null; synth.speaking = false; u.onend(); };
  let blocked = 0;
  const P = new V.Player({ onBlocked: () => blocked++ });
  P.load([{ i: -1, text: '하나. ' + '둘셋넷 '.repeat(40) }, { i: 0, text: '기사.' }]);
  P.play(); fin(); // 첫 조각 끝
  const before = spoken.length, cur = spoken[before - 1];
  P.pause(); assert.ok(P.state === 'paused', '멈춤');
  P.play(); assert.ok(spoken[spoken.length - 1] === cur, '이어 듣기는 멈춘 조각부터');
  P.stop(); ignore = true;
  P.play(0, true);
  setTimeout(() => {
    assert.ok(blocked === 1 && P.state === 'idle', '자동 재생이 무시되면 막힘으로 알림');
    console.log('mobile speech tests passed: 4');
  }, 3200);
}
// 목소리 고르기: 자연스러운 순 정렬, 녹음 목소리 폴더
{
  const order = V.koVoices([{ name: 'Yuna (Compact)', lang: 'ko-KR' }, { name: 'Microsoft SunHi Online (Natural) - Korean (Korean)', lang: 'ko-KR', localService: false }, { name: 'Google 한국의', lang: 'ko-KR' }, { name: 'Yuna (Premium)', lang: 'ko-KR' }, { name: 'Samantha', lang: 'en-US' }]).map((v) => v.name);
  assert.deepStrictEqual(order, ['Microsoft SunHi Online (Natural) - Korean (Korean)', 'Yuna (Premium)', 'Google 한국의', 'Yuna (Compact)'], '자연스러운 순');
  const man2 = Object.assign({}, man, { voices: [{ id: 'sunhi', dir: 'sunhi/' }, { id: 'hyunsu', dir: 'hyunsu/' }] });
  assert.ok(V.audioSeq(man2, news, 'all', 'B/', 'hyunsu')[1].src === 'B/hyunsu/01.mp3', '고른 녹음 목소리 폴더');
  assert.ok(V.audioSeq(man2, news, 'all', 'B/', 'nope')[1].src === 'B/01.mp3', '모르는 목소리는 기본');
  global.speechSynthesis = { getVoices: () => [{ name: 'A', lang: 'ko-KR' }, { name: 'Google 한국의', lang: 'ko-KR' }] };
  const pl = new V.Player({}); pl.synth = global.speechSynthesis;
  assert.ok(pl.voice().name === 'Google 한국의', '고르지 않으면 가장 자연스러운 기기 목소리');
  pl.voiceName = 'A'; assert.ok(pl.voice().name === 'A', '고른 기기 목소리');
  console.log('voice picker tests passed: 5');
}
