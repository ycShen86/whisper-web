/*!
 * whisper.js — the Whisper dot-matrix type system
 * Parts of Speech (VIS 2489), final project "Whisper".
 * Glyph skeletons drawn by Yanchen Shen on an 8 x 10 dot grid (Times New Roman underlay).
 *
 * Two layers:
 *   1. Skeleton  — the drawn dots (whisper-glyphs.js). Never changes.
 *   2. Particles — generated here, every frame, from a small set of parameters.
 *
 * Works as a plain <script> (window.Whisper) or as a CommonJS module (Node).
 * No dependencies. Layout + particle maths are DOM-free so the same code
 * produces the live canvas demo and the static SVG files for print.
 */
(function (root, factory) {
  var W = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = W;
  else root.Whisper = W;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Parameters
   * ------------------------------------------------------------------ */

  // Every parameter, with its default. Numbers are 0..1 unless noted.
  var DEFAULTS = {
    style: 'regular',     // 'regular' | 'italic'
    shape: 'round',       // dot shape: 'round' = the user (human) | 'square' = anything the AI says
    register: 'full',     // 'full' (solid) | 'whisper' (hollow) | 'aside' (narration)
    volume: 0.25,         // YOUR volume (how much it matters to you) -> dot SIZE. 0.25 = drawn r25, 0.6 = r50, 1 = r75
    stability: 0.5,       // AI volume (how many of 10 samples agree). Square (AI) text only:
                          //   share of squares that are opaque; the rest stay translucent. Never all opaque (loud != true).
                          //   Round (user) text ignores it: always the default density.
    volumeAI: null,       // legacy: grey ghost ring at another size (not used by the demo any more)
    uncertainty: 0,       // scatter, flicker, dropout, particles spilling out of the cell
    grain: 0,             // 0 = solid dot, 1 = dot dissolved into fine particles
    grille: 0,            // regular gaps, like a confessional grille (oracle)
    collapse: 0,          // the skeleton breaking apart (creature)
    displacement: 0,      // longitudinal wave amplitude, in grid cells
    wavelength: 7,        // wave length, in grid cells
    speed: 0.5,           // wave speed, cycles per second
    distance: 0,          // 0 = close and legible, 1 = far: detail drops out
    narration: 'halo',    // aside style: 'halo' | 'grain' | 'echo'
    tracking: 1,          // empty columns between letters
    samples: 10,          // AI text only: how many samples the model draws for one line
    sampleRate: 4,        //   LIVE: samples arriving per second while the model is actually sampling.
                          //   Each arrival redraws the squares; after the last one the text settles.
    replayRate: 1.2,      //   REPLAY: after sampling, the text replays those same steps, slower, in a loop.
    adopt: 0,             // 0..1: AI text you take as your own. Squares round off into dots and become fully opaque.
    age: null,            //   seconds since the line arrived (null = use t). 0 = sampling starts now.
    canaryLost: 0         // 0..1 — how far the voice has drifted toward the creature
  };

  // Speakers are presets over the same skeleton.
  var ROLES = {
    user: {
      label: 'User', note: 'Your own voice. Round dots. Full voice when you mean it; a whisper (hollow dots) when the thought is still unsure: nothing is committed until you say it.', registers: ['full', 'whisper'],
      shape: 'round', style: 'italic', register: 'full', volume: 0.3, uncertainty: 0, grain: 0,
      grille: 0, collapse: 0, displacement: 0
    },
    assistant: {
      label: 'Assistant', note: 'Explains the interface when you are lost. Like a small local model: it only answers questions about the system itself, so it samples fast, settles and does not replay. What still flickers is its uncertainty about this one question. Square, steady. Full voice only.', registers: ['full'], stability: 0.85,
      sampleRate: 12, replayRate: 0,
      shape: 'square', style: 'regular', register: 'full', volume: 0.3, uncertainty: 0.04, grain: 0,
      grille: 0, collapse: 0, displacement: 0.04
    },
    oracle: {
      label: 'Oracle', note: 'Gives prompts while you brainstorm. Square, gapped. Whispers until you confirm; its asides tell you how sure and where from.', registers: ['whisper', 'full', 'aside'], stability: 0.5,
      sampleRate: 4, replayRate: 1.2,
      shape: 'square', style: 'regular', register: 'whisper', volume: 0.3, uncertainty: 0.15, grain: 0,
      grille: 0.35, collapse: 0, displacement: 0.2
    },
    creature: {
      label: 'Creature', note: 'Appears when the space breaks down. Can be met, not summoned. Full voice only.', registers: ['full'], stability: 0.25,
      sampleRate: 4, replayRate: 1.2,
      shape: 'square', style: 'regular', register: 'full', volume: 0.3, uncertainty: 0.7, grain: 0.65,
      grille: 0, collapse: 0.45, displacement: 0.5
    }
  };

  var REGISTERS = {
    full:    { label: 'Full voice', note: 'What you said, or a whisper you confirmed. Solid dots.' },
    whisper: { label: 'Whisper (sotto voce)', note: 'An AI prompt you have not accepted yet. Hollow outline.' },
    aside:   { label: 'Aside (narration)', note: 'Information about a whisper: how sure, where from. Small core, soft halo.' }
  };

  var AI_SIZE = 0.3;   // the one size of every AI square (between Yanchen Shen's r25 and r50)
  var NUMERIC = ['volume', 'stability', 'uncertainty', 'grain', 'grille', 'collapse', 'displacement'];

  /** Merge defaults, a role preset and overrides, then apply canary drift. */
  function resolve(params) {
    var p = {}, k;
    for (k in DEFAULTS) p[k] = DEFAULTS[k];
    if (params && params.role && ROLES[params.role]) {
      var r = ROLES[params.role];
      for (k in r) if (k !== 'label' && k !== 'note' && k !== 'registers') p[k] = r[k];
    }
    if (params) for (k in params) if (params[k] !== undefined && k !== 'role') p[k] = params[k];
    p.role = params && params.role;
    // your whisper: an unsure thought is never quite still. A little scatter, flicker and displacement, and a slow breath in size.
    if (p.role === 'user' && p.register === 'whisper') {
      if (!(params && params.uncertainty != null)) p.uncertainty = 0.14;
      if (!(params && params.displacement != null)) p.displacement = 0.15;   // the line drifts back and forth, like the oracle's whisper but gentler
      p.breathe = 1;
    }
    if (p.shape !== 'square') p.stability = 0.5;   // user text: default density, only size changes
    // AI text: the square has one default size. Its volume shows only as opacity (stability).
    // (While you adopt a line, the caller moves the size toward yours.)
    else if (!(p.adopt > 0)) p.volume = AI_SIZE;
    // Canary lost: every voice slides toward the creature.
    if (p.canaryLost > 0) {
      var c = ROLES.creature, d = Math.min(1, p.canaryLost) * 0.85;
      NUMERIC.forEach(function (key) {
        if (key === 'volume' || key === 'stability') return;   // loudness is not what breaks
        p[key] = p[key] + (c[key] - p[key]) * d;
      });
    }
    return p;
  }

  /* ------------------------------------------------------------------ *
   * Glyphs
   * ------------------------------------------------------------------ */

  var glyphData = (root && root.WHISPER_GLYPHS) || null;
  var autoGlyph = null;   // optional fallback provider: fn(char, style) -> glyph | null
  var autoCache = {};

  function setGlyphs(data) { glyphData = data; }
  function setAutoGlyphs(fn) { autoGlyph = fn; autoCache = {}; }

  function hasDrawn(ch, style) {
    ch = String(ch).toLowerCase();
    return !!(glyphData && glyphData.styles[style] && glyphData.styles[style][ch]);
  }

  function getGlyph(ch, style) {
    if (hasDrawn(ch, style)) return { g: glyphData.styles[style][ch], drawn: true };
    var other = style === 'italic' ? 'regular' : 'italic';
    if (autoGlyph) {
      var key = style + ':' + ch;
      if (!(key in autoCache)) autoCache[key] = autoGlyph(ch, style);
      if (autoCache[key]) return { g: autoCache[key], drawn: false };
    }
    if (hasDrawn(ch, other)) return { g: glyphData.styles[other][ch], drawn: true };
    return null;
  }

  /* ------------------------------------------------------------------ *
   * Deterministic noise
   * ------------------------------------------------------------------ */

  function hash(a, b) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  var TAU = Math.PI * 2;
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  // volume -> dot radius in grid cells. Anchored to Yanchen Shen's drawings:
  // r25 / r50 / r75 at a 77 px pitch.
  var RADIUS_STOPS = [[0, 0.1], [0.25, 25 / 77], [0.6, 50 / 77], [1, 75 / 77]];
  function radiusFor(v) {
    v = clamp(v, 0, 1);
    for (var i = 1; i < RADIUS_STOPS.length; i++) {
      var a = RADIUS_STOPS[i - 1], b = RADIUS_STOPS[i];
      if (v <= b[0]) return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0]));
    }
    return RADIUS_STOPS[RADIUS_STOPS.length - 1][1];
  }

  /* ------------------------------------------------------------------ *
   * Layout: text -> skeleton dots in grid units
   * ------------------------------------------------------------------ */

  var GRAINS_MAX = 44;
  var LINE_ROWS = 13;     // 12 rows of glyph (incl. descender) + 1 gap
  var SPACE = 4;          // columns for a word space

  /**
   * layout(text, opts) -> { dots, width, height, missing }
   * opts: { style, tracking, seed, maxCols }
   * Each dot: { c, r, gi (glyph index), drawn, seed, grains[], nb[] }
   */
  function layout(text, opts) {
    opts = opts || {};
    var style = opts.style || 'regular';
    var tracking = opts.tracking == null ? 1 : opts.tracking;
    var seed = opts.seed || 1;
    var maxCols = opts.maxCols || Infinity;
    var dots = [], missing = [], x = 0, line = 0, width = 0, gi = 0;
    // The whole system is lowercase only: whispering is the opposite of shouting in capitals.
    var words = String(text).toLowerCase().split(/(\s+)/);

    // Optical spacing: letters are fitted by their row profiles, not their bounding boxes, so
    // slanted (italic) and open letters sit as close as their shapes allow. On every row, and its
    // neighbours above and below, a letter keeps at least `tracking` empty columns from the one before.
    function profile(g) {
      var L = {}, R = {};
      for (var k = 0; k < g.dots.length; k++) {
        var c = g.dots[k][0] - g.minCol, r = g.dots[k][1];
        if (L[r] == null || c < L[r]) L[r] = c;
        if (R[r] == null || c > R[r]) R[r] = c;
      }
      return { L: L, R: R, w: g.maxCol - g.minCol + 1 };
    }
    function placeWord(w, x0) {
      var xs = [], prevR = null, prevEnd = x0, x = x0;
      for (var i = 0; i < w.length; i++) {
        var G = getGlyph(w[i], style);
        var P = G ? profile(G.g) : null;
        if (i > 0) {
          var nx = null;
          if (P && prevR) {
            for (var r in P.L) for (var dr = -1; dr <= 1; dr++) {
              var pr = prevR[+r + dr];
              if (pr == null) continue;
              var need = pr + 1 + tracking - P.L[r] - (dr === 0 ? 0 : 1);
              if (nx == null || need > nx) nx = need;
            }
          }
          var bbox = prevEnd + 1 + tracking;
          x = nx == null ? bbox : Math.max(nx, bbox - 3);   // never tighter than 3 columns into the box
        }
        xs.push({ x: x, G: G, P: P });
        if (P) {
          prevR = {};
          for (var rr in P.R) prevR[rr] = x + P.R[rr];
          prevEnd = x + P.w - 1;
        } else { prevR = null; prevEnd = x + 2; }
      }
      return { xs: xs, end: prevEnd + 1 };
    }

    for (var wi = 0; wi < words.length; wi++) {
      var w = words[wi];
      if (!w) continue;
      if (/^\s+$/.test(w)) {
        if (w.indexOf('\n') >= 0) { line += (w.match(/\n/g) || []).length; x = 0; }
        else if (x > 0) x += SPACE;
        continue;
      }
      var pl = placeWord(w, x);
      if (x > 0 && pl.end > maxCols) { line++; x = 0; pl = placeWord(w, 0); }
      for (var i = 0; i < w.length; i++) {
        var ch = w[i], G = pl.xs[i].G, gx = pl.xs[i].x;
        if (!G) {
          missing.push(ch);
          // placeholder: a faint 3 x 5 block so the gap stays visible
          for (var py = 4; py <= 8; py += 2) for (var px = 0; px < 3; px += 2)
            dots.push(makeDot(gx + px, line * LINE_ROWS + py, gi, false, seed, true));
          gi++; continue;
        }
        var g = G.g, start = dots.length;
        for (var k = 0; k < g.dots.length; k++) {
          var d = g.dots[k];
          dots.push(makeDot(gx + d[0] - g.minCol, line * LINE_ROWS + d[1], gi, G.drawn, seed, false));
        }
        linkNeighbours(dots, start, dots.length);
        gi++;
      }
      x = pl.end;
      width = Math.max(width, x);
    }
    return { dots: dots, width: width, height: (line + 1) * LINE_ROWS - 1, lines: line + 1, missing: missing };
  }

  function makeDot(c, r, gi, drawn, seed, placeholder) {
    var id = dotsMade++;
    var s = [];
    for (var k = 0; k < 10; k++) s.push(hash(id * 31 + seed, k + 7));
    var grains = [];
    for (var j = 0; j < GRAINS_MAX; j++) {
      grains.push({
        a: hash(id, 100 + j) * TAU,             // angle
        d: Math.sqrt(hash(id, 200 + j)),        // distance from centre (0..1, area-uniform)
        s: hash(id, 300 + j),                   // size
        w: hash(id, 400 + j) * 2 - 1            // spin direction / speed
      });
    }
    return { c: c, r: r, gi: gi, drawn: drawn, placeholder: placeholder, s: s, grains: grains, nb: [], nd: [] };
  }
  var dotsMade = 0;

  function linkNeighbours(dots, a, b) {
    for (var i = a; i < b; i++) for (var j = i + 1; j < b; j++) {
      var dx = dots[i].c - dots[j].c, dy = dots[i].r - dots[j].r;
      var d2 = dx * dx + dy * dy;
      if (d2 <= 1.01) dots[i].nb.push(j);
      else if (d2 <= 2.01) dots[i].nd.push(j);
    }
  }

  /* ------------------------------------------------------------------ *
   * Frame: skeleton + parameters + time -> drawing primitives
   * ------------------------------------------------------------------ */

  /**
   * frame(lay, params, t, lens) -> { prims, register, p }
   * prim: { k: kind, x, y, r, a }  (grid units, alpha 0..1)
   * kinds: dot | grain | core | bridge | halo | echo | ghost | placeholder
   * lens (optional): { x, y, radius } in grid units — leaning in restores detail.
   */
  function frame(lay, params, t, lens) {
    var p = resolve(params);
    t = t || 0;
    var prims = [];
    var SS = p.shape === 'square' ? sampleStep(p, t) : null;
    var R = radiusFor(p.volume);
    var Rai = p.volumeAI == null ? null : radiusFor(p.volumeAI);
    var u = p.uncertainty, k = p.collapse, D = p.displacement;
    var reg = p.register;
    var dots = lay.dots;
    var pos = new Array(dots.length);

    for (var i = 0; i < dots.length; i++) {
      var d = dots[i], s = d.s;
      if (d.placeholder) { prims.push({ k: 'placeholder', x: d.c, y: d.r, r: 0.12, a: 0.35 }); pos[i] = null; continue; }

      // distance: how much detail survives (leaning in with the lens restores it)
      var dist = p.distance;
      if (lens && dist > 0) {
        var lx = d.c - lens.x, ly = d.r - lens.y;
        var near = clamp(1 - Math.sqrt(lx * lx + ly * ly) / lens.radius, 0, 1);
        dist *= 1 - near * near * (3 - 2 * near);
      }
      if (dist > 0.25) {
        var keep = 1 - 0.8 * clamp((dist - 0.25) / 0.75, 0, 1);
        var b = BAYER[((d.r & 3) << 2) | (d.c & 3)];
        if (b >= keep * 16) { pos[i] = null; continue; }
      }

      // grille: regular gaps on alternate rows, like the slats of a confessional grille
      if (p.grille > 0 && (Math.round(d.r) & 1) === 1 && s[0] < p.grille) { pos[i] = null; continue; }


      // uncertainty + collapse: dots flicker out
      var drop = u * 0.28 + k * 0.3;
      if (drop > 0 && s[1] < drop * (0.7 + 0.3 * Math.sin(t * (0.8 + s[2]) + s[3] * TAU))) { pos[i] = null; continue; }

      // position
      var x = d.c, y = d.r;
      // longitudinal wave: particles move back and forth along the line (compression / rarefaction)
      if (D > 0) x += D * Math.sin(TAU * (d.c / p.wavelength - p.speed * t));
      // uncertainty: each dot wanders inside (and beyond) its cell
      if (u > 0) {
        x += u * (0.22 * (s[4] - 0.5) * 2 + 0.25 * Math.sin(t * (1.3 + s[5] * 1.7) + s[6] * TAU));
        y += u * (0.22 * (s[7] - 0.5) * 2 + 0.25 * Math.cos(t * (1.1 + s[8] * 1.9) + s[9] * TAU));
      }
      // collapse: the skeleton gives way and sags
      if (k > 0) {
        x += k * ((s[5] - 0.5) * 2.2 + 0.6 * Math.sin(t * 0.4 + s[2] * TAU));
        y += k * k * (s[6] * 2.4) + k * 0.4 * Math.sin(t * 0.5 + s[3] * TAU);
      }
      pos[i] = [x, y];

      var a = 1 - 0.55 * dist;
      // AI volume (square text only): how many squares are opaque. The rest stay translucent,
      // and a few always do, because an agent sounding sure is not the same as being right.
      if (p.shape === 'square') { var ao = opacityFor(p.stability, i, s[2], SS); a *= ao + (1 - ao) * clamp(p.adopt || 0, 0, 1); }
      var rr = R * (1 + 0.5 * dist);
      var solid = 1 - p.grain * 0.9;

      if (reg === 'aside') {
        var core = Math.max(0.13, R * 0.36);
        if (p.narration === 'halo') prims.push({ k: 'halo', x: x, y: y, r: Math.max(R, 0.38) * 1.2, a: 0.3 * a });
        if (p.narration === 'echo') prims.push({ k: 'echo', x: x + 0.35, y: y - 0.35, r: core, a: 0.28 * a });
        if (solid > 0.05) prims.push({ k: 'core', x: x, y: y, r: core, a: a * solid, id: i });
      } else {
        if (p.breathe) rr *= 1 + 0.09 * Math.sin(t * TAU * (0.35 + 0.15 * hash(i, 71)) + hash(i, 72) * TAU);   // a slow, uneven breath
        if (solid > 0.05) prims.push({ k: 'dot', x: x, y: y, r: rr, a: a * solid, id: i });
      }

      // grains: the fine particle layer
      var n = 0;
      if (p.grain > 0) n = Math.round(p.grain * (10 + 34 * clamp(p.volume, 0, 1)));
      if (reg === 'aside' && p.narration === 'grain') n = Math.max(n, Math.round(8 + 20 * p.volume));
      n = Math.min(n, GRAINS_MAX);
      var spread = (reg === 'aside' ? Math.max(R, 0.35) * 1.2 : rr) * (1 + u * 1.6 + k * 2.2);
      var gr = 0.065 + 0.07 * clamp(p.volume, 0, 1);
      for (var j = 0; j < n; j++) {
        var g = d.grains[j];
        var ang = g.a + t * g.w * (0.3 + u * 1.5);
        var rad = spread * g.d * (1 + u * 0.35 * Math.sin(t * 2 + g.a * 3));
        prims.push({ k: 'grain', x: x + Math.cos(ang) * rad, y: y + Math.sin(ang) * rad, r: gr * (0.6 + g.s * 0.8), a: a * (reg === 'aside' ? 0.6 : 1), id: i, gj: j });
      }

      // agency: the AI's original judgement stays as a grey ring
      if (Rai != null && Math.abs(Rai - R) > 0.015) prims.push({ k: 'ghost', x: d.c, y: d.r, r: Rai, a: 0.9 });
    }

    // narration bridges: tiny dots between neighbouring cores (Yanchen Shen's narration_1 / _2)
    if (reg === 'aside') {
      for (var q = 0; q < dots.length; q++) {
        if (!pos[q]) continue;
        var nb = dots[q].nb;
        for (var m = 0; m < nb.length; m++) {
          var o = pos[nb[m]];
          if (!o) continue;
          prims.push({ k: 'bridge', x: (pos[q][0] + o[0]) / 2, y: (pos[q][1] + o[1]) / 2, r: 0.08, a: 0.95 * (1 - 0.55 * p.distance), id: q, gj: 99 + m });
        }
      }
    }
    return { prims: prims, register: reg, shape: p.shape === 'square' ? 'square' : 'round', morph: p.shape === 'square' ? clamp(p.adopt || 0, 0, 1) : 0, p: p, t: t, width: lay.width, height: lay.height };
  }

  /* ------------------------------------------------------------------ *
   * Renderers
   * ------------------------------------------------------------------ */

  // AI volume -> opacity of one square. opaque share runs from 8% (0) to 88% (1): never all.
  var OPAQUE_MIN = 0.08, OPAQUE_MAX = 0.88, TRANSLUCENT = 0.2;
  // Each refresh is one more sample: every square redraws opaque / translucent with
  // probability = share. Agreeing samples look steady; disagreeing ones flicker.
  var REPLAY_HOLD = 4;   // replay: steps to rest on the final state before starting again

  /**
   * sampleStep(p, t) -> { k, f, n, live, share(k) }
   * Where the line is in its sampling: k = samples back so far (0..n), f = 0..1 into the next.
   * live = the model is sampling right now (real rate); otherwise the text replays the
   * same steps at replayRate. Running agreement wobbles early and lands on `stability` at k = n.
   */
  function sampleStep(p, t) {
    var n = Math.max(1, Math.round(p.samples || 10));
    var age = p.age == null ? t : p.age;
    var live = false, x;
    if (!(p.sampleRate > 0)) x = n;
    else if (age < n / p.sampleRate) { live = true; x = Math.max(0, age) * p.sampleRate; }
    else if (!(p.replayRate > 0)) x = n;
    else x = ((age - n / p.sampleRate) * p.replayRate) % (n + REPLAY_HOLD);
    var k = Math.min(n, Math.floor(x)), f = k >= n ? 1 : x - k;
    var st = p.stability == null ? 0.5 : clamp(p.stability, 0, 1);
    var line = p.seed || 0;
    function share(kk) {
      var target = OPAQUE_MIN + (OPAQUE_MAX - OPAQUE_MIN) * st;
      if (kk >= n) return target;
      return clamp(target + (hash(line * 37 + kk, 91) - 0.5) * 0.7 * (1 - kk / n), OPAQUE_MIN, OPAQUE_MAX);
    }
    return { k: k, f: f, n: n, live: live, st: st, share: share };
  }

  // state of one square after kk samples (0 = nothing back yet: translucent).
  // Not every square is redrawn at every sample: the more the samples agree, the fewer change.
  function drawAt(i, kk, S) {
    if (kk <= 0) return 0;
    var redo = 0.2 + 0.8 * (1 - S.st);
    for (var back = 0; back < kk - 1; back++) if (hash(i * 977 + kk - back, 56) < redo) break;
    var kd = kk - back;
    return hash(i * 131 + kd, 55) < S.share(kd) ? 1 : 0;
  }
  function opacityFor(st, i, ph, S) {
    var prev = drawAt(i, S.k, S), on = prev;
    if (S.k < S.n) {
      var nxt = drawAt(i, S.k + 1, S);
      var fade = clamp((S.f - 0.65 - ph * 0.2) / 0.15, 0, 1);   // switch near the end of each step, slightly staggered
      on = prev + (nxt - prev) * fade;
    }
    return TRANSLUCENT + (1 - TRANSLUCENT) * on;
  }
  var SQ = 0.8862269;   // square half-side / circle radius: same ink area (sqrt(pi)/2)
  var COLORS = { ink: '#111111', paper: '#ffffff', ghost: '#b5b5b5', faint: '#d9d9d9' };

  /**
   * drawCanvas(ctx, fr, o)
   * o: { x, y (px origin), cell (px per grid unit), ink, paper, ghost, hairline }
   */
  function drawCanvas(ctx, fr, o) {
    var ink = o.ink || COLORS.ink, paper = o.paper || COLORS.paper;
    var S = o.cell, ox = o.x || 0, oy = o.y || 0;
    var P = fr.prims, i, q;
    var OA = o.alpha == null ? 1 : o.alpha;   // overall opacity for this frame
    var sq = fr.shape === 'square', mo = fr.morph || 0;
    function circle(q, r) {
      if (sq) {
        var h = r * (SQ + (1 - SQ) * mo) * S, X = ox + q.x * S - h, Y = oy + q.y * S - h;
        if (mo > 0 && ctx.roundRect) { ctx.moveTo(X + 2 * h, Y + h); ctx.roundRect(X, Y, 2 * h, 2 * h, h * mo); } else ctx.rect(X, Y, 2 * h, 2 * h);
        return;
      }
      ctx.moveTo(ox + q.x * S + r * S, oy + q.y * S); ctx.arc(ox + q.x * S, oy + q.y * S, r * S, 0, TAU);
    }

    // halos (aside, narration)
    for (i = 0; i < P.length; i++) {
      q = P[i]; if (q.k !== 'halo') continue;
      var cx = ox + q.x * S, cy = oy + q.y * S, rad = q.r * S;
      var gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, rgba(ink, q.a)); gr.addColorStop(0.55, rgba(ink, q.a * 0.6)); gr.addColorStop(1, rgba(ink, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.fill();
    }

    if (fr.register === 'whisper') {
      // hollow: union of the dots, drawn as a single outline (Yanchen Shen's whisper_hollow)
      var lw = Math.max(1, (o.hairline || 0.045) * S);
      ctx.fillStyle = ink; ctx.beginPath();
      for (i = 0; i < P.length; i++) { q = P[i]; if (q.k === 'dot' && q.a > 0.5) circle(q, q.r + lw / 2 / S); }
      ctx.fill();
      ctx.fillStyle = paper; ctx.beginPath();
      for (i = 0; i < P.length; i++) { q = P[i]; if (q.k === 'dot' && q.a > 0.5) circle(q, Math.max(0, q.r - lw / 2 / S)); }
      ctx.fill();
      // fading dots (dissolving into grain) are drawn as thin rings
      ctx.strokeStyle = ink; ctx.lineWidth = lw;
      for (i = 0; i < P.length; i++) {
        q = P[i]; if (q.k !== 'dot' || q.a > 0.5) continue;
        ctx.globalAlpha = q.a * 2; ctx.beginPath(); circle(q, q.r); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // AI full voice: a crisp answer inside its 10 samples (sample layers).
    // The small core is what it says, on the grid. Behind it, 10 translucent squares = the 10 samples.
    // Agreeing samples stack on the answer (sure); disagreeing ones pull away, deeper layers bigger and
    // further out, the core trembles, sits off the grid and dims (unsure). Canary lost and the creature keep
    // the drift rendering; outlines and rounding off (adopt) keep the plain squares.
    var Lw = 0;
    if (sq && fr.register === 'full' && !(o.outline > 0) && fr.p && fr.p.role !== 'creature' && fr.p.layers !== false)
      Lw = (1 - clamp((fr.morph || 0) * 2, 0, 1)) * (1 - clamp((fr.p.canaryLost || 0) * 1.5, 0, 1));
    if (Lw > 0.01) drawSampleLayers(ctx, fr, P, ox, oy, S, ink, OA * Lw, o.sampleInk);

    // solid layers, batched by alpha
    var order = fr.register === 'whisper' ? ['echo', 'core', 'bridge', 'grain', 'placeholder'] : ['echo', 'dot', 'core', 'bridge', 'grain', 'placeholder'];
    for (var oi = 0; oi < order.length; oi++) {
      var kind = order[oi];
      ctx.fillStyle = kind === 'placeholder' ? (o.ghost || COLORS.ghost) : ink;
      // o.outline (px): draw dots and cores as an outline stroke instead of a fill
      var stroke = o.outline > 0 && (kind === 'dot' || kind === 'core');
      if (stroke) { ctx.strokeStyle = ink; ctx.lineWidth = o.outline; }
      var paint = stroke ? function () { ctx.stroke(); } : function () { ctx.fill(); };
      var lastA = -1;
      ctx.beginPath();
      for (i = 0; i < P.length; i++) {
        q = P[i]; if (q.k !== kind) continue;
        var a = Math.round(q.a * 20) / 20 * (kind === 'dot' ? 1 - Lw : 1);
        if (a < 0.01) continue;
        if (a !== lastA) { paint(); ctx.globalAlpha = a * OA; ctx.beginPath(); lastA = a; }
        circle(q, q.r);
      }
      paint();
    }
    ctx.globalAlpha = 1;

    // ghost rings last, so they read over loud dots too
    ctx.strokeStyle = o.ghost || COLORS.ghost; ctx.lineWidth = Math.max(1, 0.05 * S);
    ctx.beginPath();
    for (i = 0; i < P.length; i++) { q = P[i]; if (q.k === 'ghost') circle(q, q.r); }
    ctx.stroke();
  }

  function drawSampleLayers(ctx, fr, P, ox, oy, S, ink, A, layerInk) {
    // room v2: the 10 samples may be drawn in their own colour (layerInk); the answer stays in ink
    var st = fr.p.stability == null ? 0.5 : clamp(fr.p.stability, 0, 1);
    var u = clamp((0.9 - st) / 0.5, 0, 1);   // 0 = sure (9-10 of 10 agree) .. 1 = unsure (4 of 10 or fewer)
    function L(a, b) { return a + (b - a) * u; }
    var tight = L(0.06, 0.12), spread = L(0.06, 0.38), grow = L(0.15, 1.1), drift = L(0.2, 1.6);
    var la = L(0.075, 0.0525), ghost = L(0.22, 0.154), every = L(9, 4), amp = L(0.45, 0.8);
    var shake = 0.1 * u, jit = 0.5 * u, coreK = L(0.34, 0.28), blink = 0.4 * u;
    var T = fr.t || 0, seed = (fr.p.seed || 0) * 1000, N = 10, n = -1, i, k, q;
    var cores = [];
    // size: the AI's default size (AI_SIZE) draws exactly the study; louder or quieter (Overlap) scales the stack and the answer, capped
    var vk = clamp(Math.sqrt((fr.p.volume == null ? AI_SIZE : fr.p.volume) / AI_SIZE), 0.25, 1.15);
    ctx.fillStyle = layerInk || ink;
    for (var pi = 0; pi < P.length; pi++) {
      q = P[pi]; if (q.k !== 'dot') continue; n++; i = n + seed;
      var x = ox + q.x * S, y = oy + q.y * S;
      var base = 0.9 * vk * S;   // the stack stays inside its cell, so the word keeps its gaps
      // now and then one sample flickers off to one side, then comes back
      for (k = 0; k < N; k++) {
        var ph = (T + hash(i, k + 80) * every * 7) % every, dur = 0.35;
        if (ph < dur) {
          var cyc = Math.floor((T + hash(i, k + 80) * every * 7) / every), f = Math.sin(Math.PI * ph / dur);
          var gx = (hash(i * 3 + cyc, k) - 0.5) * 2 * amp * S, gy = (hash(i * 5 + cyc, k + 3) - 0.5) * 2 * amp * S, gs = base * 0.8;
          ctx.globalAlpha = A * ghost * f; ctx.fillRect(x + gx - gs / 2, y + gy - gs / 2, gs, gs);
        }
      }
      // the 10 samples, back to front: deeper layers are bigger and drift further
      ctx.globalAlpha = A * la;
      for (k = N - 1; k >= 0; k--) {
        var depth = k / (N - 1), agree = hash(i, k) < st;
        var off = (agree ? tight : spread) * (1 + drift * depth);
        var dx = (hash(i, k + 20) - 0.5) * 2 * off * S, dy = (hash(i, k + 40) - 0.5) * 2 * off * S;
        var sz = base * (0.75 + 0.25 * hash(i, k + 60)) * (1 + grow * depth);
        ctx.fillRect(x + dx - sz / 2, y + dy - sz / 2, sz, sz);
      }
      // the answer
      var c = coreK * vk * S, jx = (hash(i, 7) - 0.5) * jit * S, jy = (hash(i, 8) - 0.5) * jit * S;
      if (shake > 0) {
        var w1 = 1.3 + hash(i, 9) * 1.7, w2 = 1.1 + hash(i, 10) * 1.9;
        jx += shake * S * (Math.sin(T * w1 * TAU + n) * 0.6 + Math.sin(T * w2 * 11.3 + n * 2) * 0.4);
        jy += shake * S * (Math.sin(T * w2 * TAU + n * 3) * 0.6 + Math.sin(T * w1 * 9.7 + n) * 0.4);
        var ph2 = (T + hash(i, 11) * 15) % 3;
        if (ph2 < 0.25) { var c2 = Math.floor((T + hash(i, 11) * 15) / 3); jx += (hash(i, c2 + 200) - 0.5) * 0.3 * S; jy += (hash(i, c2 + 300) - 0.5) * 0.3 * S; }
      }
      var ca = 0.35 + 0.65 * q.a;   // the 10-sample opacity still shows on the answer
      if (blink > 0 && hash(i, 12) < blink) ca *= 0.12 + 0.88 * (0.5 + 0.5 * Math.sin(T * (0.6 + hash(i, 13) * 0.9) * TAU + hash(i, 14) * TAU));
      cores.push(x + jx - c / 2, y + jy - c / 2, c, ca);
    }
    ctx.fillStyle = ink;
    for (var j = 0; j < cores.length; j += 4) { ctx.globalAlpha = A * cores[j + 3]; ctx.fillRect(cores[j], cores[j + 1], cores[j + 2], cores[j + 2]); }
    ctx.globalAlpha = 1;
  }

  function rgba(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')';
  }

  /** toSVG(fr, o) -> SVG string. o: { cell, pad, ink, paper, ghost, background } */
  function toSVG(fr, o) {
    o = o || {};
    var S = o.cell || 10, pad = o.pad == null ? 2 : o.pad;
    var ink = o.ink || COLORS.ink, paper = o.paper || COLORS.paper;
    var W = (fr.width + pad * 2) * S, H = (fr.height + pad * 2) * S;
    var ox = pad * S, oy = pad * S;
    function n(v) { return Math.round(v * 100) / 100; }
    var sq = fr.shape === 'square';
    function cr(q, r, extra) { return '<circle cx="' + n(ox + q.x * S) + '" cy="' + n(oy + q.y * S) + '" r="' + n(Math.max(0, r) * S) + '"' + (extra || '') + '/>'; }
    function c(q, r, extra) {
      if (sq) { var mo = fr.morph || 0, h = Math.max(0, r) * (SQ + (1 - SQ) * mo) * S; return '<rect x="' + n(ox + q.x * S - h) + '" y="' + n(oy + q.y * S - h) + '" width="' + n(2 * h) + '" height="' + n(2 * h) + '"' + (mo > 0 ? ' rx="' + n(h * mo) + '"' : '') + (extra || '') + '/>'; }
      return '<circle cx="' + n(ox + q.x * S) + '" cy="' + n(oy + q.y * S) + '" r="' + n(Math.max(0, r) * S) + '"' + (extra || '') + '/>'; }
    var out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + n(W) + '" height="' + n(H) + '" viewBox="0 0 ' + n(W) + ' ' + n(H) + '">');
    out.push('<defs><radialGradient id="whisper-halo"><stop offset="0" stop-color="' + ink + '" stop-opacity="1"/><stop offset="0.55" stop-color="' + ink + '" stop-opacity="0.6"/><stop offset="1" stop-color="' + ink + '" stop-opacity="0"/></radialGradient></defs>');
    if (o.background !== false) out.push('<rect width="100%" height="100%" fill="' + paper + '"/>');
    var P = fr.prims, i, q;
    var halo = [], hol1 = [], hol2 = [], rings = [], layers = { echo: [], dot: [], core: [], bridge: [], grain: [], placeholder: [] }, ghosts = [];
    var lw = (o.hairline || 0.045);
    for (i = 0; i < P.length; i++) {
      q = P[i];
      var op = q.a < 0.999 ? ' fill-opacity="' + n(q.a) + '"' : '';
      if (q.k === 'halo') halo.push(cr(q, q.r, ' fill="url(#whisper-halo)" opacity="' + n(q.a) + '"'));
      else if (q.k === 'ghost') ghosts.push(c(q, q.r));
      else if (q.k === 'dot' && fr.register === 'whisper') {
        if (q.a > 0.5) { hol1.push(c(q, q.r + lw / 2)); hol2.push(c(q, q.r - lw / 2)); }
        else rings.push(c(q, q.r, ' stroke-opacity="' + n(q.a * 2) + '"'));
      } else if (layers[q.k]) layers[q.k].push(c(q, q.r, op));
    }
    if (halo.length) out.push('<g id="halo">' + halo.join('') + '</g>');
    if (hol1.length) out.push('<g id="hollow-outer" fill="' + ink + '">' + hol1.join('') + '</g><g id="hollow-inner" fill="' + paper + '">' + hol2.join('') + '</g>');
    if (rings.length) out.push('<g id="hollow-fading" fill="none" stroke="' + ink + '" stroke-width="' + n(lw * S) + '">' + rings.join('') + '</g>');
    ['echo', 'dot', 'core', 'bridge', 'grain'].forEach(function (k) {
      if (layers[k].length) out.push('<g id="' + k + '" fill="' + ink + '">' + layers[k].join('') + '</g>');
    });
    if (layers.placeholder.length) out.push('<g id="not-drawn-yet" fill="' + (o.ghost || COLORS.ghost) + '">' + layers.placeholder.join('') + '</g>');
    if (ghosts.length) out.push('<g id="ai-original" fill="none" stroke="' + (o.ghost || COLORS.ghost) + '" stroke-width="' + n(0.05 * S) + '">' + ghosts.join('') + '</g>');
    out.push('</svg>');
    return out.join('\n');
  }

  /* ------------------------------------------------------------------ *
   * Optional: auto skeletons for letters Yanchen Shen has not drawn yet.
   * Rasterises a serif (Times New Roman) onto the same 8 x 10 grid in the
   * browser. Drawn glyphs always win. Clearly a placeholder.
   * ------------------------------------------------------------------ */
  function canvasAutoGlyphs(doc) {
    var S = 24, COLS = 12, ROWS = 13;
    var cv = doc.createElement('canvas'); cv.width = COLS * S; cv.height = ROWS * S;
    var cx = cv.getContext('2d', { willReadFrequently: true });
    return function (ch, style) {
      if (!/\S/.test(ch)) return null;
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.fillStyle = '#000';
      // cap height = 8 rows (row 1 to baseline row 9); Times cap height is ~0.662 em
      var size = (8 / 0.662) * S;
      cx.font = (style === 'italic' ? 'italic ' : '') + 'bold ' + size + 'px "Times New Roman", Times, serif';
      cx.textBaseline = 'alphabetic';
      cx.fillText(ch, 1.5 * S, 9.5 * S);
      var img = cx.getImageData(0, 0, cv.width, cv.height).data;
      var dots = [];
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        var hit = 0, tot = 0;
        for (var yy = -0.4; yy <= 0.41; yy += 0.2) for (var xx = -0.4; xx <= 0.41; xx += 0.2) {
          var px = Math.round((c + 0.5 + xx) * S), py = Math.round((r + 0.5 + yy) * S);
          tot++; if (img[(py * cv.width + px) * 4 + 3] > 100) hit++;
        }
        if (hit / tot > 0.3) dots.push([c, r]);
      }
      if (!dots.length) return null;
      var cs = dots.map(function (d) { return d[0]; }), rs = dots.map(function (d) { return d[1]; });
      return { dots: dots, minCol: Math.min.apply(null, cs), maxCol: Math.max.apply(null, cs), minRow: Math.min.apply(null, rs), maxRow: Math.max.apply(null, rs), auto: true };
    };
  }

  return {
    version: '0.1.0',
    DEFAULTS: DEFAULTS, ROLES: ROLES, REGISTERS: REGISTERS, COLORS: COLORS,
    resolve: resolve, radiusFor: radiusFor, AI_SIZE: AI_SIZE, sampleStep: function (params, t) { return sampleStep(resolve(params), t || 0); },
    setGlyphs: setGlyphs, setAutoGlyphs: setAutoGlyphs, hasDrawn: hasDrawn, canvasAutoGlyphs: canvasAutoGlyphs,
    layout: layout, frame: frame, drawCanvas: drawCanvas, toSVG: toSVG
  };
});
