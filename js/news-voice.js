// 온-이음 · 뉴스 음성 듣기 — 브라우저 음성 합성(Web Speech API)으로 오늘의 뉴스 요약을 한국어로 읽어 준다.
// 키·서버 없이 기기 안에서만 동작한다. 순수 함수(script)는 node 테스트에서도 쓴다.
(function (root) {
  'use strict';
  var CAT = { '출시': 'AI 출시', AI: 'AI', IT: 'IT', EDU: '교육', '정책': '교육정책', '개인정보': '개인정보보호위원회' };
  var ORD = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'];
  // 소리 내어 읽기 좋게 다듬기: 괄호 속 기자명·출처, 말줄임표, 특수 기호 정리
  function clean(t) {
    return String(t || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\[[^\]]{0,30}(기자|=)[^\]]*\]/g, '')
      .replace(/[“”"‘’'「」『』]/g, '')
      .replace(/…|\.\.\./g, ', ')
      .replace(/[·ㆍ]/g, ', ')
      .replace(/\s*[|/]\s*/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  // 90자에서 잘린 요약(…로 끝남)은 마지막 낱말 조각을 버리고 문장을 닫는다
  function end(s) {
    s = String(s || '').trim();
    if (/(…|\.\.\.)$/.test(s)) s = s.replace(/(…|\.\.\.)$/, '').replace(/\s+\S*$/, '');
    s = clean(s).replace(/[,\s]+$/, '');
    return s && !/[.!?。]$/.test(s) ? s + '.' : s;
  }
  // 읽을 대본: [{i: 기사 번호(-1은 인사말), text}]
  function script(news, cat) {
    var items = (news && news.items || []).map(function (n, i) { return { n: n, i: i }; })
      .filter(function (x) { return !cat || cat === 'all' || x.n.cat === cat; });
    var d = news && news.date ? new Date(news.date + 'T08:20:00+09:00') : null;
    // 한국 시간 기준 날짜(월·일을 같은 시각에서 읽어야 12월 1일이 11월 1일로 읽히지 않는다)
    var kst = d && !isNaN(d) ? new Date(d.getTime() + 9 * 36e5) : null;
    var day = kst ? (kst.getUTCMonth() + 1) + '월 ' + kst.getUTCDate() + '일 ' : '오늘 ';
    var out = [{ i: -1, text: day + '온이음 뉴스 브리핑입니다. ' + (cat && cat !== 'all' ? (CAT[cat] || cat) + ' 뉴스 ' : '뉴스 ') + items.length + '개를 읽어 드릴게요.' }];
    items.forEach(function (x, k) {
      var lines = (x.n.lines || []).filter(function (l) { return !/요약할 설명문이 없는 기사/.test(l); }).map(end).join(' ');
      out.push({ i: x.i, text: (ORD[k] || (k + 1)) + ' 번째, ' + (CAT[x.n.cat] || x.n.cat || '') + ' 소식. ' + end(x.n.title) + (x.n.source ? ' 출처는 ' + clean(x.n.source) + '. ' : ' ') + lines });
    });
    out.push({ i: -1, text: '오늘 브리핑은 여기까지입니다. 좋은 하루 보내세요.' });
    return out;
  }
  // 긴 문장은 일부 브라우저(크롬)에서 중간에 끊겨서 문장 단위로 나눠 읽는다
  // 긴 문장은 일부 브라우저(크롬의 구글 음성은 약 15초)에서 중간에 끊겨서 짧게(약 90자) 나눠 읽는다.
  // 문장 경계 → 쉼표 → 띄어쓰기 순서로 자른다.
  var MAXC = 90;
  function split90(sent) {
    if (sent.length <= MAXC) return [sent];
    var out = [], cur = '';
    sent.split(/(?<=,)\s+|\s+/).forEach(function (w) {
      if (cur && (cur + ' ' + w).length > MAXC) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) out.push(cur);
    return out;
  }
  function chunks(text) {
    var out = [], cur = '';
    String(text).split(/(?<=[.!?。])\s+/).forEach(function (sent) {
      split90(sent).forEach(function (p) { if (cur && (cur + ' ' + p).length > MAXC) { out.push(cur); cur = p; } else cur = cur ? cur + ' ' + p : p; });
    });
    if (cur) out.push(cur);
    return out;
  }
  // 기기 음성의 '사람 같은 정도' 점수: 신경망·온라인·프리미엄·향상됨 음성이 가장 자연스럽고, compact·eSpeak 같은 옛 합성음은 뒤로
  function naturalScore(v) {
    var n = String((v && v.name) || '') + ' ' + String((v && v.voiceURI) || ''), s = 0;
    if (/Natural|Neural|Online/i.test(n)) s += 6;
    if (/Premium|프리미엄/i.test(n)) s += 5;
    if (/Enhanced|향상/i.test(n)) s += 4;
    if (/Google/i.test(n)) s += 3;
    if (/Samsung|삼성/i.test(n)) s += 2;
    if (/Yuna|유나|SunHi|선희|InJoon|인준|Hyunsu|현수|Heami|Sora|Minsu|Jian|Suhyun/i.test(n)) s += 1;
    if (/compact|eSpeak|espeak|Novelty|Bad News|Bells|Whisper/i.test(n)) s -= 6;
    if (v && v.localService === false) s += 1; // 온라인 음성이 대개 더 자연스럽다
    return s;
  }
  function koVoices(list) {
    return (list || []).filter(function (v) { return /^ko/i.test(v.lang || ''); })
      .map(function (v, k) { return { v: v, s: naturalScore(v), k: k }; })
      .sort(function (a, b) { return b.s - a.s || a.k - b.k; }).map(function (x) { return x.v; });
  }
  function isAndroid() { return /Android/i.test((root.navigator && root.navigator.userAgent) || ''); }

  // 브라우저 음성 합성 플레이어
  // - 잠깐 멈춤: 안드로이드 크롬·삼성 인터넷은 speechSynthesis.pause()/resume()이 제대로 동작하지 않아서
  //   멈출 때는 읽기를 끊고(cancel), 이어 들을 때는 멈춘 문장 조각부터 다시 읽는다(모든 브라우저 같은 방식).
  // - 자동 재생: 아이폰 사파리는 사용자가 누르지 않은 읽기를 오류 없이 그냥 무시해서,
  //   알림에서 바로 열 때(auto)는 3초 안에 소리가 시작되지 않으면 '막힘'으로 보고 ▶를 누르게 한다.
  function Player(opt) {
    this.opt = opt || {};
    this.rate = 1; this.seq = []; this.pos = 0; this.part = 0; this.state = 'idle';
    this.synth = root.speechSynthesis;
  }
  Player.supported = function () { return !!(root.speechSynthesis && root.SpeechSynthesisUtterance); };
  // 고른 목소리(이름)가 있으면 그 목소리, 없으면 가장 자연스러운 한국어 목소리
  Player.prototype.voice = function () {
    var vs = this.synth ? this.synth.getVoices() : [], want = this.voiceName;
    if (want) { var hit = vs.filter(function (v) { return v.name === want || v.voiceURI === want; })[0]; if (hit) return hit; }
    return koVoices(vs)[0] || null;
  };
  Player.prototype.load = function (seq) { this.stop(); this.seq = seq; this.pos = 0; this.part = 0; };
  Player.prototype._emit = function () { if (this.opt.onChange) this.opt.onChange(this.state, this.seq[this.pos] || null, this.pos); };
  Player.prototype._speak = function (auto) {
    var self = this, seg = this.seq[this.pos];
    if (!seg) { this.state = 'idle'; this.pos = 0; this.part = 0; this._emit(); return; }
    var parts = chunks(seg.text), token = this._token = {}, started = false;
    var next = function () {
      if (token !== self._token) return;
      if (self.part >= parts.length) { self.pos++; self.part = 0; self._speak(); return; }
      var u = new root.SpeechSynthesisUtterance(parts[self.part]);
      u.lang = 'ko-KR'; u.rate = self.rate; var v = self.voice(); if (v) u.voice = v;
      u.onstart = function () { started = true; };
      u.onend = function () { if (token !== self._token) return; started = true; self.part++; next(); };
      u.onerror = function (e) {
        if (token !== self._token) return;
        if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
        // 사용자가 누르기 전 자동 재생이 막힌 경우: 멈추고 ▶를 누르게 한다
        if (e && e.error === 'not-allowed') { self._blocked(); return; }
        self.part++; next();
      };
      self.synth.speak(u);
      // 일부 크롬은 오래 쉬면 엔진이 멈춘 채로 남아 있어 resume을 한 번 불러 깨운다
      try { if (self.synth.paused) self.synth.resume(); } catch (er) {}
    };
    this.state = 'playing'; this._emit(); next();
    if (auto) setTimeout(function () { if (token === self._token && !started && self.state === 'playing') self._blocked(); }, 3000);
  };
  Player.prototype._blocked = function () { this._token = null; try { this.synth.cancel(); } catch (e) {} this.state = 'idle'; this.part = 0; this._emit(); if (this.opt.onBlocked) this.opt.onBlocked(); };
  // 사파리는 cancel() 바로 뒤의 speak()를 가끔 버려서 잠깐 쉬었다가 읽는다
  Player.prototype._restart = function (auto) {
    var self = this, busy = this.synth.speaking || this.synth.pending;
    this._token = null; this.synth.cancel();
    if (busy) { var t = this._token = {}; this.state = 'playing'; this._emit(); setTimeout(function () { if (self._token === t) self._speak(auto); }, 80); }
    else this._speak(auto);
  };
  Player.prototype.play = function (at, auto) {
    if (!this.synth) return false;
    if (at != null) { this.pos = Math.max(0, Math.min(at, this.seq.length - 1)); this.part = 0; }
    this._restart(auto); return true;
  };
  Player.prototype.pause = function () { if (this.state !== 'playing') return; this._token = null; this.synth.cancel(); this.state = 'paused'; this._emit(); };
  Player.prototype.stop = function () { this._token = null; if (this.synth) this.synth.cancel(); this.state = 'idle'; this.part = 0; this._emit(); };
  Player.prototype.next = function () { this.play(Math.min(this.pos + 1, this.seq.length - 1)); };
  Player.prototype.prev = function () { this.play(Math.max(this.pos - 1, 0)); };
  Player.prototype.setRate = function (r) { this.rate = r; if (this.state === 'playing') this.play(); };

  // ---- 미리 만든 MP3로 듣기 (휴대폰 앱 안 브라우저처럼 음성 합성이 없는 곳) ----
  // 음성 파일은 news-audio 브랜치에 하루치만 있다(scripts/news/voice.mjs).
  var AUDIO_BASE = 'https://raw.githubusercontent.com/kate-young2026/on-ieum/news-audio/';
  // manifest.files: [{i, file}] — 0번은 인사말, 마지막은 끝인사, 나머지는 기사 번호(i) 순서
  // voiceId: manifest.voices의 id(예: 'hyunsu'). 없거나 모르는 목소리면 기본(폴더 맨 위) 파일
  function audioSeq(manifest, news, cat, base, voiceId) {
    if (!manifest || !news || manifest.date !== news.date || !manifest.files || !manifest.files.length) return null;
    base = base || AUDIO_BASE;
    var vo = (manifest.voices || []).filter(function (v) { return v.id === voiceId; })[0];
    if (vo && vo.dir) base += vo.dir;
    var files = manifest.files.map(function (f) { return { i: f.i, src: base + f.file }; });
    if (!cat || cat === 'all') return files;
    var want = {}; (news.items || []).forEach(function (n, i) { if (n.cat === cat) want[i] = 1; });
    var items = files.filter(function (f) { return f.i >= 0 && want[f.i]; });
    return items.length ? items.concat(files.slice(-1)) : null;
  }

  function AudioPlayer(opt) {
    this.opt = opt || {};
    this.rate = 1; this.seq = []; this.pos = 0; this.state = 'idle';
    var el = this.el = new root.Audio(), self = this;
    el.preload = 'auto';
    el.addEventListener('ended', function () { if (self.state !== 'playing') return; if (self.pos + 1 < self.seq.length) self._go(self.pos + 1); else { self.state = 'idle'; self.pos = 0; self._emit(); } });
    el.addEventListener('error', function () { if (self.state === 'playing' && self.pos + 1 < self.seq.length) self._go(self.pos + 1); });
  }
  AudioPlayer.prototype._emit = Player.prototype._emit;
  AudioPlayer.prototype.load = function (seq) { this.stop(); this.seq = seq || []; this.pos = 0; };
  AudioPlayer.prototype._go = function (k) {
    var self = this, seg = this.seq[k]; if (!seg) return;
    this.pos = k;
    if (this.el.getAttribute('src') !== seg.src) this.el.src = seg.src;
    this.el.playbackRate = this.rate;
    this.state = 'playing'; this._emit();
    if (this.state !== 'playing') return; // 화면이 방금 멈춤(미리 듣기 끝 등)을 요청한 경우
    var p = this.el.play();
    if (p && p.catch) p.catch(function (e) {
      if (e && e.name === 'NotAllowedError') { self.state = 'idle'; self._emit(); if (self.opt.onBlocked) self.opt.onBlocked(); }
    });
  };
  AudioPlayer.prototype.play = function (at) {
    if (!this.seq.length) return false;
    if (this.state === 'paused' && at == null) { this._go(this.pos); return true; }
    if (at != null) { this.pos = Math.max(0, Math.min(at, this.seq.length - 1)); try { this.el.currentTime = 0; } catch (e) {} }
    this._go(this.pos); return true;
  };
  AudioPlayer.prototype.pause = function () { if (this.state !== 'playing') return; this.el.pause(); this.state = 'paused'; this._emit(); };
  AudioPlayer.prototype.stop = function () { this.el.pause(); try { this.el.currentTime = 0; } catch (e) {} this.state = 'idle'; this._emit(); };
  AudioPlayer.prototype.next = function () { try { this.el.currentTime = 0; } catch (e) {} this._go(Math.min(this.pos + 1, this.seq.length - 1)); };
  AudioPlayer.prototype.prev = function () { try { this.el.currentTime = 0; } catch (e) {} this._go(Math.max(this.pos - 1, 0)); };
  AudioPlayer.prototype.setRate = function (r) { this.rate = r; this.el.playbackRate = r; };

  // 안드로이드 앱 안 브라우저(네이버·카카오톡·인스타 등) 알아보기 — 크롬으로 열기 안내에 쓴다
  function inApp(ua) { return /NAVER\(inapp|KAKAOTALK|Instagram|FBAN|FBAV|Line\/|DaumApps|; wv\)/i.test(String(ua || '')); }
  function chromeIntent(href) {
    var u = String(href || '').replace(/^https?:\/\//, '');
    return 'intent://' + u + '#Intent;scheme=https;package=com.android.chrome;end';
  }
  // 브라우저 음성이 실제로 쓸 만한지: 기능이 있어도 목소리가 하나도 없으면(일부 WebView) 못 읽는다
  function speechReady(timeout) {
    return new Promise(function (resolve) {
      if (!Player.supported()) return resolve(false);
      var s = root.speechSynthesis, done = false;
      var check = function () { var v = s.getVoices() || []; if (v.length && !done) { done = true; resolve(v.some(function (x) { return /^ko/i.test(x.lang); }) ? 'ko' : 'other'); } };
      check(); if (done) return;
      try { s.addEventListener('voiceschanged', check); } catch (e) { s.onvoiceschanged = check; }
      setTimeout(function () { if (!done) { done = true; resolve(false); } }, timeout || 1500);
    });
  }

  var API = { script: script, clean: clean, chunks: chunks, isAndroid: isAndroid, naturalScore: naturalScore, koVoices: koVoices, Player: Player, AudioPlayer: AudioPlayer, audioSeq: audioSeq, AUDIO_BASE: AUDIO_BASE, inApp: inApp, chromeIntent: chromeIntent, speechReady: speechReady, CAT: CAT };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.NewsVoice = API;
})(typeof window !== 'undefined' ? window : globalThis);
