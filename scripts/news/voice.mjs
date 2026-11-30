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
const VOICE = process.env.TTS_VOICE || 'ko-KR-SunHiNeural';

const news = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/news/today.json'), 'utf8'));
if (!news.items || !news.items.length) { console.log('읽을 기사가 없어 음성을 만들지 않음'); process.exit(0); }

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/\.(mp3|json)$/.test(f)) fs.unlinkSync(path.join(OUT, f));

const seq = V.script(news, 'all');
fs.writeFileSync(path.join(OUT, 'segments.json'), JSON.stringify(seq, null, 1));

const files = [];
seq.forEach((seg, k) => {
  const file = String(k).padStart(2, '0') + '.mp3';
  // edge-tts --voice ko-KR-SunHiNeural --text "…" --write-media 00.mp3
  execFileSync('edge-tts', ['--voice', VOICE, '--rate=+0%', '--text', seg.text, '--write-media', path.join(OUT, file)], { stdio: 'inherit' });
  const size = fs.statSync(path.join(OUT, file)).size;
  if (size < 1000) throw new Error(file + ' 음성 파일이 비었어요');
  files.push({ i: seg.i, file, text: seg.text });
  console.log(file, size, 'bytes');
});

fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ date: news.date, generatedAt: new Date().toISOString(), voice: VOICE, files }, null, 1));
console.log('음성', files.length, '개 →', OUT);
