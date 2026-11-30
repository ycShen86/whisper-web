/* Whisper · one send key. How long you hold it decides how the line leaves you.
 * tap = whisper (hollow, stays low) · hold = say it (rises, louder the longer) · hold until it reaches the red field = ask the AI.
 * (c) 2026 Yanchen Shen. All Rights Reserved.
 */
var WT = window.WT || (window.WT = { ink: '#111111', card: '#ffffff', page: '#fafaf8', ghost: '#b5b5b5', mute: '#8a8a86', faint: '#dcdcd8', guide: '#c8c8c4', panel: '#f4f4f2', red: '#e8321e' });

(function () {
  var W = window.Whisper;
  var roots = document.querySelectorAll('[data-sendfx]');
  if (!W || !roots.length) return;
  var T_WHISPER = 0.35, T_ASK = 1.6;   // seconds
  var dpr = Math.min(2, window.devicePixelRatio || 1);

  Array.prototype.forEach.call(roots, function (root) {
    root.innerHTML =
      '<canvas class="sx-cv"></canvas>' +
      '<div class="sx-bar"><input class="sx-in" type="text" value="or maybe a bench?" maxlength="40" aria-label="Your line">' +
      '<button class="sx-send" type="button" aria-label="Send: tap to whisper, hold to say it, hold longer to ask"><canvas class="sx-key"></canvas></button><span class="sx-lab">hold</span></div>' +
      '<div class="sx-keys"><span><b>Tap the dot</b> whisper</span><span><b>Hold</b> say it, louder the longer</span><span><b>Hold until it reaches the red</b> ask the AI</span><span class="sx-alt">or hold Enter</span></div>';
    var cv = root.querySelector('.sx-cv'), g = cv.getContext('2d');
    var inp = root.querySelector('.sx-in'), btn = root.querySelector('.sx-send'), kc = root.querySelector('.sx-key'), kg = kc.getContext('2d'), lab = root.querySelector('.sx-lab');
    var lines = [], hold = null, visible = false, lays = {};
    function lay(text) { return lays[text] || (lays[text] = W.layout(text, { style: 'italic' })); }

    function stateFor(s) {
      if (s < T_WHISPER) return { kind: 'whisper', p: { role: 'user', register: 'whisper', volume: 0.35 } };
      if (s < T_ASK) return { kind: 'say', p: { role: 'user', register: 'full', volume: 0.3 + 0.7 * Math.min(1, (s - T_WHISPER) / (T_ASK - T_WHISPER)) } };
      return { kind: 'ask', p: { role: 'user', register: 'full', volume: 1 } };
    }
    var LABEL = { whisper: 'whisper · not sure yet', say: 'said', ask: 'asked the AI' };

    /* a small tick, like a slider step: one when you cross into a new zone, one on release */
    var ac = null;
    function tick(f, v) {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        var o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime;
        o.type = 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        o.connect(a); a.connect(ac.destination); o.start(t); o.stop(t + 0.1);
      } catch (e) {}
    }

    function start(e) {
      if (hold || !inp.value.trim()) return;
      if (e) e.preventDefault();
      hold = { t0: performance.now(), kind: 'whisper', x: 0.32 + Math.random() * 0.36 }; btn.classList.add('on'); tick(880, 0.05);
    }
    function end() {
      if (!hold) return;
      var s = (performance.now() - hold.t0) / 1000, st = stateFor(s);
      var nowS = performance.now() / 1000, H = cv.clientHeight, ny = heightFor(s, H), rh = Math.min(52, H / 7);
      // no jump: the line stays exactly where the draft was. Lines already there make room by moving up a step.
      lines.push({ text: inp.value.trim().toLowerCase(), kind: st.kind, p: st.p, born: nowS, x: hold.x, y0: ny, y: ny, t: nowS });
      for (var i = lines.length - 2; i >= 0; i--) {   // newest keeps its place; each older line steps up until it clears every newer one
        var L = lines[i], ty = L.y, moved = false, guard = 0;
        while (guard++ < 10 && lines.slice(i + 1).some(function (M) { return Math.abs(M.y - ty) < rh * 0.95; })) { ty -= rh; moved = true; }
        if (moved) { L.y0 = curY(L, nowS); L.y = ty; L.t = nowS; if (L.kind !== 'ask' && ty < H * 0.3 + rh * 0.6) L.dead = L.dead || nowS; }
      }
      while (lines.length > 6 || (lines.length && lines[0].y < 6)) lines.shift();
      tick(st.kind === 'ask' ? 1320 : 990, st.kind === 'whisper' ? 0.03 : 0.08);
      hold = null; btn.className = 'sx-send'; lab.textContent = LABEL[st.kind];
    }
    btn.addEventListener('pointerdown', function (e) { btn.setPointerCapture(e.pointerId); start(e); });
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(e); });
    btn.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') end(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.repeat) start(e); });
    inp.addEventListener('keyup', function (e) { if (e.key === 'Enter') end(); });

    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(root);
    else visible = true;

    /* upward: the AI is the red field at the top. The longer you hold, the higher the line rises.
       A whisper barely leaves you; said, it rises into the room; past the edge of the red field, you are asking. */
    function heightFor(s, h) {
      var lo = h - 34, mid0 = h * 0.66, mid1 = h * 0.42, ask = h * 0.16;
      if (s < T_WHISPER) return lo - (lo - mid0) * 0.35 * (s / T_WHISPER);
      if (s < T_ASK) return mid0 - (mid0 - mid1) * (s - T_WHISPER) / (T_ASK - T_WHISPER);
      return mid1 - (mid1 - ask) * Math.min(1, (s - T_ASK) / 0.3);
    }
    function curY(L, now) { var k = Math.min(1, (now - L.t) / 0.6), e = 1 - Math.pow(1 - k, 3); return L.y0 + (L.y - L.y0) * e; }
    function draw(now) {
      var w = cv.clientWidth, h = cv.clientHeight;
      if (!w) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      // the AI's field
      var fr = Math.max(w * 0.55, h * 1.1), grd = g.createRadialGradient(w / 2, -h * 0.15, 0, w / 2, -h * 0.15, fr);
      grd.addColorStop(0, 'rgba(232,50,30,0.55)'); grd.addColorStop(0.45, 'rgba(232,50,30,0.16)'); grd.addColorStop(1, 'rgba(232,50,30,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      var edge = h * 0.3;   // the edge you cross to ask
      g.strokeStyle = 'rgba(232,50,30,0.55)'; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(0, edge); g.lineTo(w, edge); g.stroke(); g.setLineDash([]);
      g.fillStyle = WT.red; g.font = '11px ui-monospace,Menlo,monospace'; g.fillText('↑ ask the AI', 16, edge - 8);
      g.fillStyle = WT.mute; g.fillText('said', 16, h * 0.66 + 4); g.fillText('whisper', 16, h - 30);
      var rowH = Math.min(52, h / 7);
      // lines already sent: they rise to their height, then slowly fade
      for (var i = 0; i < lines.length; i++) {
        var L = lines[i], a = Math.max(0.2, 1 - (lines.length - 1 - i) * 0.2);
        if (L.dead) { a *= Math.max(0, 1 - (now - L.dead) / 0.5); if (a <= 0) continue; }   // a line pushed out of its band dissolves instead of drifting into the AI's field
        drawLine(L.text, L.p, L.x * w, curY(L, now), rowH, now, L.kind === 'ask', a, LABEL[L.kind]);
      }
      // the draft while you hold: it rises with your breath
      if (hold) {
        var s = (now * 1000 - hold.t0) / 1000, st = stateFor(s);
        if (st.kind !== hold.kind) { hold.kind = st.kind; tick(st.kind === 'ask' ? 1320 : 1100, 0.05); }
        btn.className = 'sx-send on k-' + st.kind; lab.textContent = st.kind === 'whisper' ? 'whisper' : st.kind === 'say' ? 'say it' : 'ask';
        drawLine(inp.value.trim().toLowerCase() || ' ', st.p, hold.x * w, heightFor(s, h), rowH, now, st.kind === 'ask', 1, '');
      } else if (!lines.length) {
        g.fillStyle = WT.ghost; g.font = '12px ui-monospace,Menlo,monospace'; g.fillText('hold the dot', w / 2 - 40, h - 12);
      }
    }
    function drawLine(text, p, cx, y, rowH, now, ask, alpha, label) {
      var w = g.canvas.width / dpr, L = lay(text), cell = Math.min((rowH - 14) / (L.height + 1), (w * 0.6) / (L.width + 2));
      var tw = L.width * cell, xx = Math.max(90, Math.min(w - 12 - tw, cx - tw / 2)), top = y - L.height * cell / 2;
      g.globalAlpha = alpha;
      W.drawCanvas(g, W.frame(L, p, now), { x: xx, y: top, cell: cell, ink: WT.ink, paper: WT.card, ghost: WT.ghost });
      if (label) { g.fillStyle = ask ? WT.red : WT.mute; g.font = '10px ui-monospace,Menlo,monospace'; g.fillText(label, xx, top + (L.height + 1.6) * cell); }
      g.globalAlpha = 1;
    }
    /* the key: not a button with an arrow but a breath. One dot at rest; hold it and a ring of dots
       breathes out from it. The first ring is a whisper, your own circle is saying it, the red ring is the AI's. */
    function drawKey(now) {
      var w = kc.clientWidth, h = kc.clientHeight; if (!w) return;
      if (kc.width !== Math.round(w * dpr)) { kc.width = Math.round(w * dpr); kc.height = Math.round(h * dpr); }
      kg.setTransform(dpr, 0, 0, dpr, 0, 0); kg.clearRect(0, 0, w, h);
      var cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 4, rW = R * 0.38, rS = R * 0.72, rA = R;
      var s = hold ? (now * 1000 - hold.t0) / 1000 : 0;
      var r = !hold ? 0 : s < T_WHISPER ? rW * s / T_WHISPER : s < T_ASK ? rW + (rS - rW) * (s - T_WHISPER) / (T_ASK - T_WHISPER) : Math.min(rA, rS + (rA - rS) * Math.min(1, (s - T_ASK) / 0.25));
      function ring(rad, n, col, size, a) { kg.fillStyle = col; kg.globalAlpha = a; for (var i = 0; i < n; i++) { var t = i / n * 6.2832; kg.beginPath(); kg.arc(cx + Math.cos(t) * rad, cy + Math.sin(t) * rad, size, 0, 6.2832); kg.fill(); } kg.globalAlpha = 1; }
      // guides: whisper (grey, hollow feel), your circle (ink), the AI's ring (red)
      ring(rW, 10, WT.guide, 1, 1); ring(rS, 18, WT.guide, 1, 1); ring(rA, 26, WT.red, 1, 0.5);
      // rest: the dot breathes slowly, waiting
      var rest = hold ? 0 : 0.5 + 0.5 * Math.sin(now * 2);
      kg.fillStyle = WT.ink; kg.beginPath(); kg.arc(cx, cy, 4 + rest * 1.2, 0, 6.2832); kg.fill();
      if (hold && r > 1) {
        var kind = hold.kind, col = kind === 'ask' ? WT.red : WT.ink, n = Math.max(6, Math.round(r * 0.55));
        if (kind === 'whisper') { kg.strokeStyle = col; kg.lineWidth = 1; for (var i = 0; i < n; i++) { var t = i / n * 6.2832 + now * 0.6; kg.beginPath(); kg.arc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, 2.2, 0, 6.2832); kg.stroke(); } }
        else ring(r, n, col, 2.4, 1);
      }
    }
    function loop() { if (visible) { var n = performance.now() / 1000; draw(n); drawKey(n); } requestAnimationFrame(loop); }
    requestAnimationFrame(loop);
  });
})();
