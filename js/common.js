// 온-이음 공통: 낮/밤 테마 기억, 방 레일 표시, 넓은 방의 탭(data-wtab ↔ data-wpane, 주소 #탭 기억)
(function () {
  var root = document.documentElement;
  try { var s = localStorage.getItem('onieum-theme'); if (s) root.dataset.theme = s; } catch (e) {}
  if (!root.dataset.theme) root.dataset.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme-toggle]'); if (!b) return;
    e.preventDefault();
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('onieum-theme', root.dataset.theme); } catch (er) {}
  });
  function showTab(id, push) {
    var tabs = document.querySelectorAll('[data-wtab]'); if (!tabs.length) return;
    var ok = false; tabs.forEach(function (t) { if (t.dataset.wtab === id) ok = true; });
    if (!ok) id = tabs[0].dataset.wtab;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', t.dataset.wtab === id ? 'true' : 'false'); });
    document.querySelectorAll('[data-wpane]').forEach(function (p) { p.hidden = p.dataset.wpane !== id; });
    if (push) try { history.replaceState(null, '', '#' + id); } catch (e) {}
    document.dispatchEvent(new CustomEvent('wtab', { detail: id }));
  }
  window.OnShowTab = showTab;
  document.addEventListener('DOMContentLoaded', function () {
    document.addEventListener('click', function (e) { var t = e.target.closest('[data-wtab]'); if (t) { e.preventDefault(); showTab(t.dataset.wtab, true); } });
    if (document.querySelector('[data-wtab]')) showTab(decodeURIComponent(location.hash.slice(1)), false);
  });
})();
