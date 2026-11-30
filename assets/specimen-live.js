/* Whisper specimen, live: every cell is drawn by the type engine, so it moves the way the playground does.
 * (c) 2026 Rita. All Rights Reserved.
 */
(function () {
  var W = window.Whisper, root = document.getElementById('specLive');
  if (!W || !root) return;
  var REG = ['full', 'whisper', 'aside'];
  var rows = [];
  ['user', 'assistant', 'oracle', 'creature'].forEach(function (r) {
    var regs = W.ROLES[r].registers;
    rows.push({ label: r, cells: REG.map(function (g) {
      return regs.indexOf(g) < 0 ? null : { p: { role: r, register: g, narration: 'halo' }, cap: (W.REGISTERS[g] || { label: g }).label.toLowerCase() };
    }) });
  });
  function sweep(name, role, vals, map) {
    rows.push({ label: name, cells: vals.map(function (v) {
      var p = { role: role, register: 'full' }; map(p, v);
      return { p: p, cap: name + ' ' + v };
    }) });
  }
  var V5 = [0, 0.25, 0.5, 0.75, 1];
  sweep('volume', 'user', [0.05, 0.25, 0.6, 1], function (p, v) { p.volume = v; });
  sweep('stability', 'oracle', V5, function (p, v) { p.stability = v; p.grille = 0; });
  sweep('uncertainty', 'user', V5, function (p, v) { p.uncertainty = v; });
  sweep('grain', 'user', V5, function (p, v) { p.grain = v; });
  sweep('grille', 'oracle', V5, function (p, v) { p.grille = v; });
  sweep('displacement', 'user', V5, function (p, v) { p.displacement = v; });
  sweep('distance', 'user', V5, function (p, v) { p.distance = v; });
  sweep('collapse', 'user', V5, function (p, v) { p.collapse = v; });

  var html = '<div class="sl-head">whisper · specimen, live. Lowercase only. Skeleton by Rita, 8 × 10 grid. First four rows: full voice / whisper / aside. Then one parameter per row, 0 → 1.</div>';
  rows.forEach(function (r, i) {
    html += '<div class="sl-row"><div class="sl-lab">' + r.label + '</div>';
    r.cells.forEach(function (c, j) {
      html += c ? '<figure class="sl-c"><canvas data-r="' + i + '" data-c="' + j + '"></canvas><figcaption>' + c.cap + '</figcaption></figure>'
                : '<figure class="sl-c sl-no"><span>not used</span></figure>';
    });
    html += '</div>';
  });
  root.innerHTML = html;

  var lays = {};
  function lay(style) { return lays[style] || (lays[style] = W.layout('whisper', { style: style })); }
  var cells = Array.prototype.map.call(root.querySelectorAll('canvas'), function (cv) {
    var c = rows[+cv.dataset.r].cells[+cv.dataset.c];
    return { cv: cv, g: cv.getContext('2d'), p: c.p, t0: Math.random() * 6 };
  });
  var dpr = Math.min(2, window.devicePixelRatio || 1), visible = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { rootMargin: '200px' }).observe(root);
  } else visible = true;
  var t0 = performance.now() / 1000;
  function loop() {
    if (visible) {
      var now = performance.now() / 1000;
      cells.forEach(function (c) {
        var w = c.cv.clientWidth, h = c.cv.clientHeight;
        if (!w) return;
        if (c.cv.width !== Math.round(w * dpr)) { c.cv.width = Math.round(w * dpr); c.cv.height = Math.round(h * dpr); }
        var p = Object.assign({}, c.p); p.age = ((now - t0 + c.t0) % 12);
        var L = lay(W.ROLES[p.role].style || 'regular');
        var cell = Math.min(w / (L.width + 3), h / (L.height + 2));
        var ox = (w - L.width * cell) / 2, oy = (h - L.height * cell) / 2;
        c.g.setTransform(dpr, 0, 0, dpr, 0, 0); c.g.clearRect(0, 0, w, h);
        W.drawCanvas(c.g, W.frame(L, p, now + c.t0), { x: ox, y: oy, cell: cell, ink: '#111111', paper: '#ffffff', ghost: '#b5b5b5' });
      });
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
