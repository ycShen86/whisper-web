/* Whisper catalog: Form studies.
 * One word, one parameter of the chapter, driven by the interface action that changes it in the build.
 * Each study can also sound: a small Web Audio voice whose breath, loudness, filter and echo follow the same value.
 * (c) 2026 Yanchen Shen. All Rights Reserved.
 */
var WT = window.WT || (window.WT = { ink: '#111111', card: '#ffffff', page: '#fafaf8', ghost: '#b5b5b5', mute: '#8a8a86', faint: '#dcdcd8', guide: '#c8c8c4', panel: '#f4f4f2', red: '#e8321e' });

(function () {
  var W = window.Whisper;
  if (!W) return;

  /* ---------- chapter configs ---------- */
  // v is always 0..1. params(v, s) returns the Whisper params; sound(v, s) returns audio targets.
  var FX = {
    distance: {
      param: 'distance', action: 'Lean in',
      hint: 'Move the pointer over the word to lean in. The slider sets how far away it is.',
      lens: true,
      params: function (v) { return { role: 'user', register: 'full', distance: v }; },
      sound: function (v, s) {
        var d = s.near != null ? v * (1 - s.near) : v;
        return { noise: 0.32, voice: 0, lp: 300 + 7700 * Math.pow(1 - d, 2), gain: 0.03 + 0.4 * (1 - d) };
      }
    },
    breath: {
      param: 'breath', action: 'Hold send',
      hint: 'Press and hold to say it in full voice. Let go and it falls back to breath alone.',
      hold: true,
      params: function (v) { return { role: 'user', register: v > 0.5 ? 'whisper' : 'full', volume: 0.3 }; },
      sound: function (v) {
        return { noise: 0.1 + 0.3 * v, voice: 0.22 * (1 - v), lp: 5000, gain: 0.3 };
      }
    },
    volume: {
      param: 'volume', action: 'Turn a fragment up',
      hint: 'Drag up or down on the word to turn it up or down. Switch to the AI to see agreement across samples instead.',
      drag: true, toggle: ['user', 'AI'],
      params: function (v, s) {
        return s.alt ? { role: 'oracle', register: 'full', stability: v, grille: 0 }
                     : { role: 'user', register: 'full', volume: 0.05 + 0.95 * v };
      },
      sound: function (v) { return { noise: 0.3, voice: 0, lp: 6000, gain: 0.02 + 0.5 * Math.pow(v, 1.4) }; }
    },
    fade: {
      param: 'collapse · grille', action: 'Ignore · Confirm',
      hint: 'Leave it and the whisper loosens and collapses. Click to confirm it: it comes back in full voice.',
      idle: true,
      params: function (v, s) {
        return { role: 'oracle', register: s.confirmed > 0 ? 'full' : 'whisper', collapse: 0.75 * v, grille: 0.9 * v, uncertainty: 0.1 };
      },
      sound: function (v, s) {
        var gate = 1 - 0.9 * v * (0.5 + 0.5 * Math.sign(Math.sin(s.t * 2 * Math.PI * 7)));
        return { noise: 0.32, voice: s.confirmed > 0 ? 0.15 : 0, lp: 1200 + 5000 * (1 - v), gain: 0.32 * (1 - 0.85 * v) * gate };
      }
    },
    noise: {
      param: 'uncertainty', action: 'Check',
      hint: 'Samples that disagree scatter the dots. Click to check the word: the noise settles into a sourced aside.',
      click: true,
      params: function (v, s) {
        return s.checked > 0 ? { role: 'oracle', register: 'aside', narration: 'echo', uncertainty: v * 0.2, grain: 0 }
                             : { role: 'oracle', register: 'full', uncertainty: v, grain: 0.5 * v, grille: 0 };
      },
      sound: function (v, s) {
        var flick = 1 - 0.6 * v * Math.random();
        return { noise: 0.05 + 0.45 * v, voice: 0.16 * (1 - v), tone: 'sine', lp: 7000, gain: 0.3 * flick };
      }
    },
    echo: {
      param: 'echo', action: 'Check the source',
      hint: 'Material from outside arrives with a ghost behind it. Click to cycle how its source is marked: echo, halo, grain.',
      click: true, cycle: ['echo', 'halo', 'grain'],
      params: function (v, s) {
        return { role: 'oracle', register: 'aside', narration: s.mode, displacement: 0.5 * v, uncertainty: 0.05 };
      },
      sound: function (v, s) {
        return { noise: 0.25 + 0.4 * s.burst, voice: 0, lp: 4500, gain: 0.08 + 0.3 * s.burst, delay: 0.22 + 0.2 * v, fb: 0.15 + 0.65 * v, wet: 0.2 + 0.7 * v };
      }
    }
  };

  /* ---------- audio (one shared context, one voice per study) ---------- */
  var AC = null, noiseBuf = null, active = null;
  function ctx() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return AC;
  }
  function makeVoice() {
    var a = ctx(); if (!a) return null;
    var v = {};
    v.src = a.createBufferSource(); v.src.buffer = noiseBuf; v.src.loop = true;
    v.bp = a.createBiquadFilter(); v.bp.type = 'bandpass'; v.bp.frequency.value = 2600; v.bp.Q.value = 0.6;
    v.gN = a.createGain(); v.gN.gain.value = 0;
    v.osc = a.createOscillator(); v.osc.type = 'sawtooth'; v.osc.frequency.value = 150;
    v.oLp = a.createBiquadFilter(); v.oLp.type = 'lowpass'; v.oLp.frequency.value = 1100;
    v.gV = a.createGain(); v.gV.gain.value = 0;
    v.lp = a.createBiquadFilter(); v.lp.type = 'lowpass'; v.lp.frequency.value = 6000;
    v.out = a.createGain(); v.out.gain.value = 0;
    v.dl = a.createDelay(1); v.dl.delayTime.value = 0.25;
    v.fb = a.createGain(); v.fb.gain.value = 0;
    v.wet = a.createGain(); v.wet.gain.value = 0;
    v.an = a.createAnalyser(); v.an.fftSize = 512;
    v.src.connect(v.bp); v.bp.connect(v.gN); v.gN.connect(v.lp);
    v.osc.connect(v.oLp); v.oLp.connect(v.gV); v.gV.connect(v.lp);
    v.lp.connect(v.out); v.out.connect(v.an);
    v.out.connect(v.dl); v.dl.connect(v.fb); v.fb.connect(v.dl); v.dl.connect(v.wet); v.wet.connect(v.an);
    v.an.connect(a.destination);
    v.src.start(); v.osc.start();
    return v;
  }
  function setT(p, x) { p.setTargetAtTime(x, AC.currentTime, 0.05); }
  function applyVoice(v, s, on) {
    if (!v) return;
    setT(v.out.gain, on ? Math.min(0.6, s.gain || 0) : 0);
    setT(v.gN.gain, s.noise || 0);
    setT(v.gV.gain, s.voice || 0);
    v.osc.type = s.tone || 'sawtooth';
    setT(v.lp.frequency, s.lp || 6000);
    setT(v.dl.delayTime, s.delay || 0.25);
    setT(v.fb.gain, s.fb || 0);
    setT(v.wet.gain, s.wet || 0);
  }

  /* ---------- one study ---------- */
  var SND_ON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/></svg>', SND_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  function sndIcon(b, on) { b.innerHTML = on ? SND_ON : SND_OFF; b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); b.title = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(on)); }

  function build(el) {
    var key = el.getAttribute('data-fx'), C = FX[key];
    if (!C) return;
    el.innerHTML =
      '<canvas class="fx-cv"></canvas>' +
      '<div class="fx-bar">' +
        '<div class="fx-act"><b>' + C.action + '</b><span>' + C.hint + '</span></div>' +
        '<label class="fx-sl"><span class="fx-pn">' + C.param + '</span><input type="range" min="0" max="1" step="0.01" value="0"><span class="fx-v">0.00</span></label>' +
        (C.toggle ? '<button class="fx-tg" type="button">' + C.toggle[0] + '</button>' : '') +
        '<button class="fx-snd" type="button" aria-pressed="false" aria-label="Sound off" title="Sound off">' + SND_OFF + '</button>' +
        '<canvas class="fx-viz" width="160" height="36"></canvas>' +
      '</div>';
    var cv = el.querySelector('.fx-cv'), g = cv.getContext('2d');
    var viz = el.querySelector('.fx-viz'), vg = viz.getContext('2d');
    var sl = el.querySelector('input'), out = el.querySelector('.fx-v');
    var btn = el.querySelector('.fx-snd'), tg = el.querySelector('.fx-tg');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var lays = {};
    function lay(style) { return lays[style] || (lays[style] = W.layout('whisper', { style: style })); }
    var st = { v: 0, auto: true, lastTouch: -1e9, mouse: null, near: null, held: false, alt: false,
               confirmed: 0, checked: 0, mode: C.cycle ? C.cycle[0] : 'echo', ci: 0, burst: 0, t: 0, age0: 0 };
    var voice = null, soundOn = false;

    function touch() { st.auto = false; st.lastTouch = performance.now() / 1000; }
    sl.addEventListener('input', function () { touch(); st.v = +sl.value; });
    cv.addEventListener('mousemove', function (e) {
      var b = cv.getBoundingClientRect(); st.mouse = { x: e.clientX - b.left, y: e.clientY - b.top };
      if (C.drag && st.dragging) { touch(); st.v = Math.min(1, Math.max(0, st.dragV - (e.clientY - st.dragY) / 120)); }
    });
    cv.addEventListener('mouseleave', function () { st.mouse = null; st.dragging = false; if (C.hold) st.held = false; });
    cv.addEventListener('pointerdown', function (e) {
      touch();
      if (C.hold) st.held = true;
      if (C.drag) { st.dragging = true; st.dragY = e.clientY; st.dragV = st.v; }
      if (C.idle) { st.v = 0; st.confirmed = 2.5; }
      if (C.click && C.cycle) { st.ci = (st.ci + 1) % C.cycle.length; st.mode = C.cycle[st.ci]; st.burst = 1; }
      else if (C.click) { st.checked = st.checked > 0 ? 0 : 1e9; }
    });
    window.addEventListener('pointerup', function () { if (C.hold) st.held = false; st.dragging = false; });
    if (tg) tg.addEventListener('click', function () { st.alt = !st.alt; tg.textContent = C.toggle[st.alt ? 1 : 0]; });
    btn.addEventListener('click', function () {
      if (!ctx()) { btn.textContent = 'no audio'; return; }
      if (AC.state === 'suspended') AC.resume();
      if (!voice) voice = makeVoice();
      soundOn = !soundOn;
      if (soundOn && active && active !== stopSelf) active();
      active = soundOn ? stopSelf : null;
      sndIcon(btn, soundOn);
    });
    function stopSelf() { soundOn = false; sndIcon(btn, false); }

    var last = performance.now() / 1000;
    function loop() {
      var now = performance.now() / 1000, dt = Math.min(0.1, now - last); last = now; st.t = now;
      var visible = el.offsetParent !== null;
      if (visible) {
        // value
        if (C.hold) {
          var hd = st.held || (now - st.lastTouch > 6 && Math.sin(now * 0.9) > 0.2);
          st.v += ((hd ? 0 : 1) - st.v) * Math.min(1, dt * 6);
        } else if (C.idle) {
          if (st.confirmed > 0) st.confirmed -= dt;
          else st.v = Math.min(1, st.v + dt * 0.09);
          if (st.v >= 1 && now - st.lastTouch > 6) { st.v = 0; }   // start over so the decay keeps showing
        } else if (st.auto || now - st.lastTouch > 6) {
          st.auto = true;
          st.v = 0.5 - 0.5 * Math.cos(now * 0.45);
        }
        if (C.click && !C.cycle && st.checked > 0 && st.auto) {
          // in auto mode, a check lasts a few seconds then the noise returns
          st.checked -= dt; if (st.checked > 4) st.checked = 4;
        }
        st.burst = Math.max(0, st.burst - dt * 1.5);
        if (C.cycle && st.auto && Math.floor(now / 4) % 3 !== st.ci) { st.ci = Math.floor(now / 4) % 3; st.mode = C.cycle[st.ci]; st.burst = 0.6; }
        if (document.activeElement !== sl) sl.value = st.v.toFixed(2);
        out.textContent = st.v.toFixed(2);

        // draw the word
        var w = cv.clientWidth, h = cv.clientHeight;
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        var p = C.params(st.v, st); p.age = now - st.age0;
        var L = lay(p.style || (p.role === 'user' ? 'italic' : 'regular'));
        var cell = Math.min(w / (L.width + 6), h / (L.height + 3));
        var ox = (w - L.width * cell) / 2, oy = (h - L.height * cell) / 2;
        var lens = null; st.near = null;
        if (C.lens && st.mouse) {
          lens = { x: (st.mouse.x - ox) / cell, y: (st.mouse.y - oy) / cell, radius: 9 };
          var cx = L.width / 2, cy = L.height / 2, dx = lens.x - cx, dy = lens.y - cy;
          st.near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / (L.width * 0.6));
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
        W.drawCanvas(g, W.frame(L, p, now, lens), { x: ox, y: oy, cell: cell, ink: WT.ink, paper: WT.card, ghost: WT.ghost });

        // sound + visualizer
        var s = C.sound(st.v, st);
        if (voice) applyVoice(voice, s, soundOn);
        drawViz(s);
      } else if (soundOn) {
        applyVoice(voice, { gain: 0 }, false);
      }
      requestAnimationFrame(loop);
    }
    var wave = new Uint8Array(256);
    function drawViz(s) {
      var W2 = viz.width, H2 = viz.height;
      vg.clearRect(0, 0, W2, H2);
      vg.strokeStyle = soundOn ? WT.ink : WT.mute; vg.lineWidth = 1; vg.beginPath();
      if (soundOn && voice) {
        voice.an.getByteTimeDomainData(wave);
        for (var i = 0; i < wave.length; i++) { var x = i / (wave.length - 1) * W2, y = H2 / 2 + (wave[i] - 128) / 128 * H2 * 1.6; i ? vg.lineTo(x, y) : vg.moveTo(x, y); }
      } else {
        // silent preview: the same mix, drawn rather than heard
        var amp = Math.min(1, (s.gain || 0) * 2.4), n = s.noise || 0, vo = s.voice || 0, sm = Math.max(0.15, Math.min(1, (s.lp || 6000) / 8000));
        var prev = 0;
        for (var j = 0; j < 80; j++) {
          var r = (Math.random() * 2 - 1) * n * 2; prev = prev + (r - prev) * sm;
          var y2 = H2 / 2 + (prev + vo * 2 * Math.sin(j * 0.9 + st.t * 20)) * amp * H2 * 0.45;
          var x2 = j / 79 * W2; j ? vg.lineTo(x2, y2) : vg.moveTo(x2, y2);
        }
      }
      vg.stroke();
    }
    requestAnimationFrame(loop);
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll('.fx[data-fx]'), build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
