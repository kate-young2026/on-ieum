// 뉴스 듣기용 음성 파일 만들기.
// 휴대폰의 네이버·카카오톡 같은 앱 안 브라우저(안드로이드 WebView)에는 음성 합성(speechSynthesis)이 없어서,
// 브라우저가 직접 읽지 못할 때 쓸 MP3를 미리 만들어 둔다. listen.html과 같은 대본(js/news-voice.js script)을 쓴다.
//
// 사용: node scripts/news/voice.mjs <출력 폴더>
//   - <출력 폴더>/segments.json 에 읽을 대본을 쓰고, edge-tts(pip)로 구간별 MP3(00.mp3, 01.mp3 …)를 만든 뒤
//   - <출력 폴더>/manifest.json 에 {date, voice, files:[{i, file, text}]}를 적는다.
// 저장소 기록이 커지지 않도록 워크플로가 이 폴더를 news-audio 브랜치에 하루치만(기록 없이) 올린다.
// 음성 생성이 실패해도 뉴스 수집·알림은 그대로 두고, 듣기 화면은 브라우저 음성으로만 동작한다.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const V = require(path.join(ROOT, 'js/news-voice.js'));
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '.news-audio'));
// 고를 수 있는 녹음 목소리(마이크로소프트 신경망 음성, edge-tts). 맨 앞이 기본값이고 폴더 맨 위에도 같은 파일을 둔다(예전 화면 호환).
// 만들기에 실패한 목소리는 건너뛰고 manifest.voices에 넣지 않는다.
const VOICES = [
  { id: 'sunhi', voice: 'ko-KR-SunHiNeural', label: '선희 (여성 · 아나운서)' },
  { id: 'hyunsu', voice: 'ko-KR-HyunsuMultilingualNeural', label: '현수 (남성 · 대화체)' },
  { id: 'injoon', voice: 'ko-KR-InJoonNeural', label: '인준 (남성 · 차분함)' }
];

const news = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/news/today.json'), 'utf8'));
if (!news.items || !news.items.length) { console.log('읽을 기사가 없어 음성을 만들지 않음'); process.exit(0); }

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/\.(mp3|json)$/.test(f)) fs.unlinkSync(path.join(OUT, f));

const seq = V.script(news, 'all');
fs.writeFileSync(path.join(OUT, 'segments.json'), JSON.stringify(seq, null, 1));
const names = seq.map((seg, k) => String(k).padStart(2, '0') + '.mp3');

function make(v, dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  seq.forEach((seg, k) => {
    const file = path.join(dir, names[k]);
    // edge-tts --voice ko-KR-SunHiNeural --text "…" --write-media 00.mp3 (실패하면 한 번 더)
    for (let t = 0; t < 2; t++) {
      try { execFileSync('edge-tts', ['--voice', v.voice, '--rate=+0%', '--text', seg.text, '--write-media', file], { stdio: 'inherit' }); break; }
      catch (e) { if (t) throw e; }
    }
    if (fs.statSync(file).size < 1000) throw new Error(v.id + '/' + names[k] + ' 음성 파일이 비었어요');
  });
}

const ok = [];
for (const v of VOICES) {
  try { make(v, path.join(OUT, v.id)); ok.push({ id: v.id, label: v.label, voice: v.voice, dir: v.id + '/' }); console.log('목소리', v.id, '완료'); }
  catch (e) { console.warn('목소리', v.id, '실패 — 건너뜀:', e.message || e); fs.rmSync(path.join(OUT, v.id), { recursive: true, force: true }); }
}
if (!ok.length) throw new Error('음성을 하나도 만들지 못했어요');
// 기본 목소리 파일을 폴더 맨 위에도 복사(예전 화면이 읽는 위치)
for (const n of names) fs.copyFileSync(path.join(OUT, ok[0].dir, n), path.join(OUT, n));
const files = seq.map((seg, k) => ({ i: seg.i, file: names[k], text: seg.text }));
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ date: news.date, generatedAt: new Date().toISOString(), voice: ok[0].voice, voices: ok, files }, null, 1));
console.log('음성', files.length, '개 ×', ok.length, '목소리 →', OUT);
