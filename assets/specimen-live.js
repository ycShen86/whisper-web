/* Whisper specimen, live: every cell is drawn by the type engine, so it moves the way the playground does.
 * (c) 2026 Yanchen Shen. All Rights Reserved.
 */
var WT = window.WT || (window.WT = { ink: '#111111', card: '#ffffff', page: '#fafaf8', ghost: '#b5b5b5', mute: '#8a8a86', faint: '#dcdcd8', guide: '#c8c8c4', panel: '#f4f4f2', red: '#e8321e' });

var SND_ON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/></svg>', SND_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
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

  var html = '';
  rows.forEach(function (r, i) {
    html += '<div class="sl-row"><div class="sl-lab">' + r.label + '</div>';
    r.cells.forEach(function (c, j) {
      html += c ? '<figure class="sl-c"><canvas data-r="' + i + '" data-c="' + j + '"></canvas><figcaption>' + c.cap + '</figcaption></figure>'
                : '<figure class="sl-c sl-no"><span>not used</span></figure>';
    });
    html += '</div>';
  });
  html += '<div class="sl-bar"><button class="sl-snd" type="button" aria-pressed="false" aria-label="Sound off" title="Sound off">' + SND_OFF + '</button><span class="sl-hint">Turn the sound on, then hover a cell to hear it. The same parameters that move the dots shape the sound.</span><button class="sl-vopen" type="button">Sound visualizer</button></div>';
  root.innerHTML = html;
  /* floating visualizer: opens over the type section, can be dragged, disappears outside it */
  var fw = document.createElement('div'); fw.className = 'sl-float'; fw.hidden = true;
  fw.innerHTML = '<div class="sl-fhead"><span class="sl-ftitle">sound visualizer</span><span class="sl-seg"><button data-v="wave" class="on">Waveform</button><button data-v="particles">Particles</button><button data-v="spectrum">Spectrum</button></span><button class="sl-fx" type="button" aria-label="Close">×</button></div>'
    + '<canvas class="sl-vcv"></canvas><div class="sl-ffoot"><button class="sl-snd" type="button" aria-pressed="false" aria-label="Sound off" title="Sound off">' + SND_OFF + '</button><span>drag the bar to move</span></div>';
  document.body.appendChild(fw);
  var vbtn = document.createElement('button'); vbtn.className = 'sl-vfab'; vbtn.type = 'button'; vbtn.textContent = 'Sound visualizer'; vbtn.hidden = true;
  document.body.appendChild(vbtn);
  var fOpen = false, inType = false, fPos = null;
  function fShow() {
    fw.hidden = !(fOpen && inType); vbtn.hidden = !(inType && !fOpen);
    if (!fw.hidden) fClamp();
  }
  function fClamp() {
    var w = fw.offsetWidth, h = fw.offsetHeight, W0 = innerWidth, H0 = innerHeight;
    if (!fPos) fPos = { x: W0 - w - 24, y: H0 - h - 24 };
    fPos.x = Math.max(8, Math.min(W0 - w - 8, fPos.x)); fPos.y = Math.max(8, Math.min(H0 - h - 8, fPos.y));
    fw.style.left = fPos.x + 'px'; fw.style.top = fPos.y + 'px';
  }
  function setOpen(o) { fOpen = o; fShow(); }
  root.querySelector('.sl-vopen').addEventListener('click', function () { setOpen(true); });
  vbtn.addEventListener('click', function () { setOpen(true); });
  fw.querySelector('.sl-fx').addEventListener('click', function () { setOpen(false); });
  addEventListener('resize', function () { if (!fw.hidden) fClamp(); });
  (function () {
    var head = fw.querySelector('.sl-fhead'), drag = null;
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      drag = { x: e.clientX - fPos.x, y: e.clientY - fPos.y }; head.setPointerCapture(e.pointerId); e.preventDefault();
    });
    head.addEventListener('pointermove', function (e) { if (!drag) return; fPos.x = e.clientX - drag.x; fPos.y = e.clientY - drag.y; fClamp(); });
    head.addEventListener('pointerup', function () { drag = null; });
    head.addEventListener('pointercancel', function () { drag = null; });
  })();
  var typeSec = document.getElementById('type') || root;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { var was = inType; inType = e[0].isIntersecting; fShow(); if (inType !== was && window.__slAuto) window.__slAuto(inType); }, { rootMargin: '-35% 0px -35% 0px' }).observe(typeSec);
  } else { inType = true; }

  var lays = {};
  function lay(style) { return lays[style] || (lays[style] = W.layout('whisper', { style: style })); }
  var cells = Array.prototype.map.call(root.querySelectorAll('canvas[data-r]'), function (cv) {
    var c = rows[+cv.dataset.r].cells[+cv.dataset.c];
    return { cv: cv, g: cv.getContext('2d'), p: c.p, t0: Math.random() * 6 };
  });
  var dpr = Math.min(2, window.devicePixelRatio || 1), visible = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { rootMargin: '200px' }).observe(root);
  } else visible = true;
  /* ---- sound: hover a cell to hear it (whisper-sound.js, same engine as the playground) ---- */
  var snd = null, soundOn = false, hoverP = null, analyser = null, wave = null, spec = null, sFrame = 0;
  var sbs = [root.querySelector('.sl-snd'), fw.querySelector('.sl-snd')];
  function setSb(txt) { sbs.forEach(function (b) { if (txt === 'on' || txt === 'off') { b.innerHTML = txt === 'on' ? SND_ON : SND_OFF; b.setAttribute('aria-label', txt === 'on' ? 'Sound on' : 'Sound off'); b.title = b.getAttribute('aria-label'); } else b.textContent = txt; b.setAttribute('aria-pressed', soundOn); }); }
  function setSound(on) {
    soundOn = on;
    if (soundOn && !snd) { snd = window.WhisperSound && WhisperSound.create({ master: 0.7 }); if (!snd) { soundOn = false; setSb('No audio here'); return; } }
    if (snd) { if (soundOn) { snd.context.resume(); snd.setMaster(0.7); } else { snd.mute(true); snd.setMaster(0); } }
    if (snd && !analyser) {
      analyser = snd.context.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.8;
      snd.output.connect(analyser); wave = new Float32Array(analyser.fftSize); spec = new Float32Array(analyser.frequencyBinCount);
    }
    setSb(soundOn ? 'on' : 'off');
  }
  sbs.forEach(function (sb) { sb.addEventListener('click', function () { setSound(!soundOn); }); });
  /* the browser keeps audio asleep until the first click or key on the page; wake it then if sound should be on */
  function wake() { if (soundOn && snd && snd.context.state !== 'running') snd.context.resume(); }
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  /* scrolling into the type system opens the visualizer with sound on; leaving the section closes both */
  window.__slAuto = function (inside) { if (inside) { setOpen(true); setSound(true); } else { setOpen(false); if (soundOn) setSound(false); } };
  cells.forEach(function (c) {
    c.cv.addEventListener('mouseenter', function () { hoverP = c; });
    c.cv.addEventListener('mouseleave', function () { if (hoverP === c) hoverP = null; });
  });
  function sound() {
    if (!snd || !soundOn) return;
    if ((sFrame++ % 3) !== 0) return;
    if (hoverP) snd.update(W.resolve(hoverP.p)); else snd.mute(true);
  }

  /* ---- visualizer (ported from the playground) ---- */
  var vcv = fw.querySelector('.sl-vcv'), vg = vcv.getContext('2d'), vMode = 'wave';
  Array.prototype.forEach.call(fw.querySelectorAll('.sl-seg button'), function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); vMode = b.dataset.v;
      Array.prototype.forEach.call(fw.querySelectorAll('.sl-seg button'), function (x) { x.classList.toggle('on', x === b); }); });
  });
  var VC = WT;
  function drawViz(t) {
    if (fw.hidden) return;
    var w = vcv.clientWidth, h = vcv.clientHeight;
    if (vcv.width !== Math.round(w * dpr) || vcv.height !== Math.round(h * dpr)) { vcv.width = Math.round(w * dpr); vcv.height = Math.round(h * dpr); }
    vg.setTransform(dpr, 0, 0, dpr, 0, 0); vg.fillStyle = VC.panel; vg.fillRect(0, 0, w, h);
    var live = !!(snd && soundOn && analyser);
    if (live) { analyser.getFloatTimeDomainData(wave); analyser.getFloatFrequencyData(spec); }
    function sample(i, n) { return live ? wave[Math.floor(i / n * (wave.length - 1))] : 0; }
    var gain = 6, mid = h / 2, x, y, i;
    vg.fillStyle = VC.ink;
    if (vMode === 'particles') {
      var cols = Math.floor(w / 7), rr = 15, gap = h / (rr + 1);
      for (i = 0; i < cols; i++) {
        var dx = sample(i, cols) * gain * 22;
        for (var r = 0; r < rr; r++) {
          var jit = live ? Math.sin(i * 12.9898 + r * 78.233 + t * 3) * 0.5 : 0;
          vg.globalAlpha = 0.85; vg.beginPath(); vg.arc((i + 0.5) * 7 + dx + jit, gap * (r + 1), 1.4, 0, 6.2832); vg.fill();
        }
      }
      vg.globalAlpha = 1;
    } else if (vMode === 'wave') {
      var n = Math.floor(w / 4);
      for (i = 0; i < n; i++) { x = i * 4 + 2; y = mid - Math.max(-1, Math.min(1, sample(i, n) * gain)) * (h / 2 - 8); vg.beginPath(); vg.arc(x, y, 1.6, 0, 6.2832); vg.fill(); }
      vg.fillStyle = VC.ghost; vg.fillRect(0, mid, w, 1);
    } else {
      var bands = Math.floor(w / 10), step = 8, maxDots = Math.floor((h - 12) / step);
      for (i = 0; i < bands; i++) {
        var f0 = 40 * Math.pow(400, i / bands), f1 = 40 * Math.pow(400, (i + 1) / bands), db = -140;
        if (live) { var hz = snd.context.sampleRate / analyser.fftSize; for (var b = Math.floor(f0 / hz); b <= Math.ceil(f1 / hz) && b < spec.length; b++) db = Math.max(db, spec[b]); }
        var nd = Math.round(Math.max(0, Math.min(1, (db + 105) / 65)) * maxDots);
        for (var k = 0; k < maxDots; k++) { vg.fillStyle = k < nd ? VC.ink : VC.faint; vg.beginPath(); vg.arc(i * 10 + 5, h - 8 - k * step, k < nd ? 2.6 : 1.6, 0, 6.2832); vg.fill(); }
      }
    }
    if (!live) { vg.fillStyle = VC.mute; vg.font = '12px ui-monospace,Menlo,monospace'; vg.fillText('Sound is off. Turn it on below, then hover a cell.', 16, 22); }
    else if (!hoverP) { vg.fillStyle = VC.mute; vg.font = '12px ui-monospace,Menlo,monospace'; vg.fillText('Hover a cell to hear it.', 16, 22); }
  }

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
        W.drawCanvas(c.g, W.frame(L, p, now + c.t0), { x: ox, y: oy, cell: cell, ink: WT.ink, paper: WT.card, ghost: WT.ghost });
      });
      sound(); drawViz(now);
    } else if (snd && soundOn) snd.mute(true);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
