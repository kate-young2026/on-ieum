// 온-이음 · PC ↔ 휴대폰 실시간 동기화 (Supabase)
// 방 기록(localStorage)을 로그인한 본인의 Supabase 표(onieum_rooms)와 맞춘다. 연결 정보가 없으면 아무것도 하지 않는다.
// 규칙: 한쪽만 바뀌면 그쪽을 따르고, 양쪽이 다르게 바뀌면 이 기기 것을 올리고 서버 것은 '충돌 보관함'에 남긴다.
(function (root) {
  'use strict';
  function hash(s) { var h = 0x811c9dc5; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8) + ':' + s.length; }
  // local: {key: 문자열|null} · meta: {key: {h, at}} 지난 동기화 때 값 · remote: {key: {value, at}}
  function decide(keys, local, meta, remote) {
    var out = { push: [], pull: [], conflict: [], same: [] };
    keys.forEach(function (k) {
      var L = local[k], R = remote[k], M = meta[k];
      var lc = L != null && (!M || hash(L) !== M.h), rc = !!R && (!M || R.at !== M.at);
      if (L != null && R && hash(L) === hash(R.value)) { if (!M || M.at !== R.at || M.h !== hash(L)) out.same.push(k); return; }
      if (lc && !rc) out.push.push(k);
      else if (rc && !lc) out.pull.push(k);
      else if (lc && rc) out.conflict.push(k);
      else if (L == null && R) out.pull.push(k);
    });
    return out;
  }
  var FAMILY = ['onieum-timetable', 'onieum-living', 'onieum-play'];
  function syncKeys(rooms, family) {
    return rooms.map(function (r) { return r.key || r; }).filter(function (k) { return !/^onieum-(album|lock|sync)/.test(k) && (family || FAMILY.indexOf(k) < 0); });
  }
  var API = { hash: hash, decide: decide, syncKeys: syncKeys, FAMILY: FAMILY };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.OnSync = API;
  if (typeof document === 'undefined') return;

  // ================= 브라우저 =================
  // supabase-js 2.120.0 UMD를 저장소에 함께 둔다(CDN이 막혀도 동작). 경로는 이 파일 기준.
  var LIB = (function () { var s = root.document && document.currentScript; return s && s.src ? s.src.replace(/sync\.js(\?.*)?$/, 'vendor/supabase.js') : 'js/vendor/supabase.js'; })();
  var META = 'onieum-sync-meta', SET = 'onieum-sync-settings', CFG = 'onieum-sync-config', CONF = 'onieum-sync-conflicts';
  function jget(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function config() { var c = jget(CFG, null) || root.ONIEUM_SYNC || {}; return { url: String(c.url || '').trim().replace(/\/+$/, ''), anonKey: String(c.anonKey || '').trim() }; }
  function settings() { var s = jget(SET, {}); if (s.family == null) s.family = true; return s; }
  function keys() { return syncKeys((root.OnStore && root.OnStore.ROOMS) || [], settings().family); }
  var device = /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? '휴대폰' : 'PC';
  var state = { status: 'off', email: '', last: jget(SET, {}).last || '', msg: '' }, client = null, busy = null, chan = null;
  function emit(extra) { if (extra) for (var k in extra) state[k] = extra[k]; try { root.dispatchEvent(new CustomEvent('onieum:sync', { detail: state })); } catch (e) {} }

  function loadLib() {
    if (root.supabase && root.supabase.createClient) return Promise.resolve(root.supabase);
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LIB; s.onload = function () { ok(root.supabase); }; s.onerror = function () { no(new Error('동기화 도구를 불러오지 못했어요(인터넷 확인)')); }; document.head.appendChild(s); });
  }
  function init() {
    var c = config(); if (!c.url || !c.anonKey) { emit({ status: 'off' }); return Promise.resolve(null); }
    if (client) return Promise.resolve(client);
    return loadLib().then(function (sb) {
      client = sb.createClient(c.url, c.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'onieum-sync-auth' } });
      client.auth.onAuthStateChange(function (ev, session) {
        if (session) { emit({ status: 'on', email: session.user.email || '' }); listen(session.user.id); if (ev === 'SIGNED_IN') syncNow(); }
        else { emit({ status: 'signed-out', email: '' }); if (chan) { client.removeChannel(chan); chan = null; } }
      });
      return client;
    }).catch(function (e) { emit({ status: 'error', msg: e.message }); return null; });
  }

  function syncNow() {
    if (busy) return busy;
    busy = init().then(function (cl) {
      if (!cl) return null;
      return cl.auth.getSession().then(function (r) {
        var ses = r.data && r.data.session; if (!ses) { emit({ status: 'signed-out' }); return null; }
        emit({ status: 'syncing', email: ses.user.email || '' });
        var ks = keys(), local = {}, meta = jget(META, {});
        ks.forEach(function (k) { local[k] = localStorage.getItem(k); });
        return cl.from('onieum_rooms').select('key,value,updated_at').in('key', ks).then(function (res) {
          if (res.error) throw res.error;
          var remote = {}; (res.data || []).forEach(function (row) { remote[row.key] = { value: row.value, at: row.updated_at }; });
          var d = decide(ks, local, meta, remote), conf = jget(CONF, {});
          d.pull.forEach(function (k) { localStorage.setItem(k, remote[k].value); meta[k] = { h: hash(remote[k].value), at: remote[k].at }; });
          d.same.forEach(function (k) { meta[k] = { h: hash(local[k]), at: remote[k].at }; });
          d.conflict.forEach(function (k) { conf[k] = { value: remote[k].value, at: remote[k].at, saved: new Date().toISOString() }; });
          jset(CONF, conf);
          var up = d.push.concat(d.conflict).map(function (k) { return { key: k, value: local[k], device: device }; });
          var p = up.length ? cl.from('onieum_rooms').upsert(up, { onConflict: 'user_id,key' }).select('key,updated_at') : Promise.resolve({ data: [] });
          return p.then(function (r2) {
            if (r2.error) throw r2.error;
            (r2.data || []).forEach(function (row) { meta[row.key] = { h: hash(local[row.key]), at: row.updated_at }; });
            jset(META, meta);
            var s = jget(SET, {}); s.last = new Date().toISOString(); jset(SET, s);
            emit({ status: 'on', last: s.last, msg: '올림 ' + up.length + ' · 받음 ' + d.pull.length + (d.conflict.length ? ' · 충돌 ' + d.conflict.length + '(이 기기 것을 올리고 서버 것은 보관)' : '') });
            if (d.pull.length) notice(d.pull);
            return d;
          });
        });
      });
    }).catch(function (e) { emit({ status: 'error', msg: (e && e.message) || '동기화 실패' }); return null; })
      .then(function (x) { busy = null; return x; });
    return busy;
  }

  // 다른 기기에서 바뀐 기록을 바로 받기
  function listen(uid) {
    if (chan || !client) return;
    chan = client.channel('onieum-rooms-' + uid).on('postgres_changes', { event: '*', schema: 'public', table: 'onieum_rooms', filter: 'user_id=eq.' + uid }, function (p) {
      var row = p.new; if (!row || !row.key || keys().indexOf(row.key) < 0) return;
      var meta = jget(META, {}), L = localStorage.getItem(row.key), M = meta[row.key];
      if (L != null && hash(L) === hash(row.value)) { meta[row.key] = { h: hash(L), at: row.updated_at }; jset(META, meta); return; }
      if (L != null && M && hash(L) !== M.h) { syncNow(); return; } // 이 기기도 바뀌었으면 규칙대로
      localStorage.setItem(row.key, row.value); meta[row.key] = { h: hash(row.value), at: row.updated_at }; jset(META, meta);
      notice([row.key]); emit({ msg: '다른 기기에서 받은 기록이 있어요' });
    }).subscribe();
  }
  function notice(ks) {
    try { root.dispatchEvent(new CustomEvent('onieum:pulled', { detail: ks })); } catch (e) {}
    if (document.getElementById('syncBar')) return;
    var b = document.createElement('div'); b.id = 'syncBar'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:100;background:#2E2A25;color:#FAF6EE;border-radius:999px;padding:8px 8px 8px 16px;font:500 13px "Noto Sans KR",sans-serif;display:flex;gap:8px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    b.innerHTML = '다른 기기에서 바뀐 기록이 왔어요 <button style="border:0;border-radius:999px;padding:5px 12px;background:#B5531F;color:#fff;font:700 12px sans-serif;cursor:pointer">새로고침</button>';
    b.querySelector('button').onclick = function () { location.reload(); };
    document.body.appendChild(b);
  }

  // 공개 함수 (거실 저장 창구에서 씀)
  API.config = config; API.state = function () { return state; }; API.syncNow = syncNow; API.init = init;
  API.setConfig = function (url, anonKey) { if (/service_role/.test(anonKey) || /"role"\s*:\s*"service_role"/.test(atobSafe(anonKey))) throw new Error('service_role 키는 넣으면 안 돼요. anon public 키를 넣어 주세요'); jset(CFG, { url: url, anonKey: anonKey }); client = null; return init(); };
  API.signIn = function (email) { return init().then(function (cl) { if (!cl) throw new Error('먼저 연결 정보를 넣어 주세요'); return cl.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.href.split('#')[0] } }); }).then(function (r) { if (r.error) throw r.error; return r; }); };
  API.signOut = function () { return init().then(function (cl) { return cl && cl.auth.signOut(); }); };
  API.setFamily = function (on) { var s = jget(SET, {}); s.family = !!on; jset(SET, s); };
  API.settings = settings; API.device = device;
  function atobSafe(k) { try { return atob(String(k).split('.')[1].replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { return ''; } }

  // 자동: 열 때 맞추고, 화면을 떠날 때 올리고, 보는 동안 1분마다
  function auto() { if (!config().url) { emit({ status: 'off' }); return; } init().then(function (cl) { if (cl) syncNow(); }); }
  document.addEventListener('visibilitychange', function () { if (config().url && client) syncNow(); });
  setInterval(function () { if (client && document.visibilityState === 'visible') syncNow(); }, 60000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})(typeof window !== 'undefined' ? window : this);
