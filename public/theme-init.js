(function () {
  var t = 'system';
  try { var s = localStorage.getItem('harbor-theme'); if (s === 'light' || s === 'dark') t = s; } catch (e) {}
  var light = t === 'light' || (t === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', light ? '#f4efe5' : '#161310');
})();
