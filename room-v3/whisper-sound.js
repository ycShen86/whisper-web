/*!
 * whisper-sound.js — sound for the Whisper type system.
 * Everything is synthesised with the Web Audio API (no audio files).
 * The same parameters that move the dots shape the sound:
 *
 *   register      full = voiced (a hum with pitch)   whisper = unvoiced (breath only, no pitch)
 *                 aside = softer breath, muffled, with a short echo
 *   speaker       user: no voice, only the interface tick (the slider sound), at an even pace
 *                 assistant: thin clear tone · oracle: breath
 *                 creature: rough low voice + rumble
 *   volume        YOUR volume: loudness
 *   stability     AI volume: how many voices sing in unison — like 10 samples agreeing or not
 *   uncertainty   crackle (short noise grains) + the pitch wavers
 *   grain         denser, finer crackle
 *   grille        the sound is chopped by a regular gate, like speaking through slats
 *   displacement  tremolo at the wave speed: the sound swells as the dots compress
 *   distance      far = muffled and quiet; leaning in brightens it
 *   collapse      a low rumble rises and the pitch sinks
 *   canary lost   follows automatically, because the parameters drift toward the creature
 *
 * Usage:
 *   const snd = WhisperSound.create();       // call from a click (browsers need a gesture)
 *   snd.update(Whisper.resolve(params), { lean: 0..1 });
 *   snd.setMaster(0..1); snd.setPan(-1..1); snd.stop();
 *   Several voices in one graph: WhisperSound.create({ context: snd.context, destination: snd.output })
 */
(function (root) {
  'use strict';

  var VOICES = {
    user:      { hz: 130, type: 'sawtooth', formant: 700,  voiced: 1 },
    assistant: { hz: 523, type: 'sine',     formant: 2400, voiced: 0.8 },
    oracle:    { hz: 196, type: 'triangle', formant: 1200, voiced: 0.4 },
    creature:  { hz: 62,  type: 'sawtooth', formant: 380,  voiced: 1 }
  };

  function create(opts) {
    opts = opts || {};
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    var shared = !!opts.context;
    var ac = opts.context || new AC();   // pass opts.context to run several voices in one audio graph
    var T = function () { return ac.currentTime; };
    function set(param, v, tc) { param.setTargetAtTime(v, T(), tc || 0.08); }

    // shared white-noise buffer
    var nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    function noise() { var s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.start(); return s; }

    // --- output chain: mix -> tremolo -> grille gate -> distance lowpass -> echo -> master -> limiter
    var mix = ac.createGain();
    var trem = ac.createGain();
    var gate = ac.createGain();
    var far = ac.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 12000; far.Q.value = 0.5;
    var dry = ac.createGain(), wet = ac.createGain(); wet.gain.value = 0;
    var delay = ac.createDelay(1); delay.delayTime.value = 0.19;
    var fb = ac.createGain(); fb.gain.value = 0.35;
    var master = ac.createGain(); master.gain.value = 0;
    var limiter = ac.createDynamicsCompressor(); limiter.threshold.value = -14; limiter.ratio.value = 8;
    var outGain = ac.createGain(); outGain.gain.value = opts.master == null ? 0.7 : opts.master;
    mix.connect(trem); trem.connect(gate); gate.connect(far);
    far.connect(dry); far.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet);
    dry.connect(master); wet.connect(master); master.connect(limiter); limiter.connect(outGain);
    var outPan = ac.createStereoPanner ? ac.createStereoPanner() : null;   // left / right, for voices placed in space
    if (outPan) { outGain.connect(outPan); outPan.connect(opts.destination || ac.destination); } else outGain.connect(opts.destination || ac.destination);

    // tremolo LFO (displacement)
    var tremLfo = ac.createOscillator(); tremLfo.frequency.value = 0.5;
    var tremDepth = ac.createGain(); tremDepth.gain.value = 0;
    tremLfo.connect(tremDepth); tremDepth.connect(trem.gain); tremLfo.start();
    // grille gate LFO (square)
    var gateLfo = ac.createOscillator(); gateLfo.type = 'square'; gateLfo.frequency.value = 7;
    var gateDepth = ac.createGain(); gateDepth.gain.value = 0;
    gateLfo.connect(gateDepth); gateDepth.connect(gate.gain); gateLfo.start();

    // --- breath: band-passed noise (unvoiced)
    var breathSrc = noise();
    var breathBP = ac.createBiquadFilter(); breathBP.type = 'bandpass'; breathBP.frequency.value = 1800; breathBP.Q.value = 0.9;
    var breathHP = ac.createBiquadFilter(); breathHP.type = 'highpass'; breathHP.frequency.value = 400;
    var breath = ac.createGain(); breath.gain.value = 0;
    breathSrc.connect(breathHP); breathHP.connect(breathBP); breathBP.connect(breath); breath.connect(mix);

    // --- voice: oscillator through a formant (voiced)
    var osc = ac.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 130;
    var osc2 = ac.createOscillator(); osc2.type = 'sine'; osc2.frequency.value = 130.7;
    var wob = ac.createOscillator(); wob.frequency.value = 5.3;            // pitch waver (uncertainty)
    var wobDepth = ac.createGain(); wobDepth.gain.value = 0;
    wob.connect(wobDepth); wobDepth.connect(osc.detune); wobDepth.connect(osc2.detune); wob.start();
    var formant = ac.createBiquadFilter(); formant.type = 'lowpass'; formant.frequency.value = 900; formant.Q.value = 2;
    var voice = ac.createGain(); voice.gain.value = 0;
    osc.connect(formant); osc2.connect(formant); formant.connect(voice); voice.connect(mix);
    osc.start(); osc2.start();
    // AI volume (stability): extra voices in unison, slightly detuned, like samples that agree
    var chorus = [0.988, 1.013, 0.994, 1.007].map(function (ratio) {
      var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 130 * ratio; o.start();
      o.connect(formant); return { o: o, ratio: ratio };
    });
    var chorusG = [];
    chorus.forEach(function (c) { var g = ac.createGain(); g.gain.value = 0; c.o.disconnect(); c.o.connect(g); g.connect(formant); chorusG.push(g); });

    // --- the user: no voice at all, just the interface's own tick (the same sound as turning a slider),
    //     repeated at a calm, even pace. Louder = higher and stronger; uncertainty makes the pace uneven.
    var hOut = ac.createGain(); hOut.gain.value = 0; hOut.connect(outGain);   // straight to the output, like the slider tick
    var hOn = false, hNext = 0, hShaky = 0, hEffort = 0.5, hSoft = false;   // hSoft: your whisper, an unsure thought
    function syllables() {   // schedule ticks a little ahead
      if (!hOn) { hNext = T(); return; }
      if (hNext < T()) hNext = T() + 0.05;
      while (hNext < T() + 0.25) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = hEffort > 0.5 ? 1320 : 880;   // the two slider ticks: up and down
        var pk = (0.04 + 0.12 * hEffort) * (hSoft ? 0.35 : 1);   // a whisper: the same tick, much softer
        g.gain.setValueAtTime(0.0001, hNext); g.gain.exponentialRampToValueAtTime(pk, hNext + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, hNext + 0.08);
        o.connect(g); g.connect(hOut); o.start(hNext); o.stop(hNext + 0.1);
        hNext += (hSoft ? 0.62 : 0.42) * (1 + (hSoft ? Math.max(hShaky, 0.5) : hShaky) * (Math.random() - 0.5) * 1.2);   // a whisper hesitates
      }
    }

    // --- rumble (collapse)
    var rumbleSrc = noise();
    var rumbleLP = ac.createBiquadFilter(); rumbleLP.type = 'lowpass'; rumbleLP.frequency.value = 110; rumbleLP.Q.value = 3;
    var rumble = ac.createGain(); rumble.gain.value = 0;
    rumbleSrc.connect(rumbleLP); rumbleLP.connect(rumble); rumble.connect(mix);

    // --- crackle (uncertainty + grain): short noise grains, scheduled ahead
    var crackleBus = ac.createGain(); crackleBus.gain.value = 0.9; crackleBus.connect(mix);
    var rate = 0, grainLen = 0.012, crackleGain = 0, nextT = 0, crackleTone = 3000;
    var timer = setInterval(function () {
      syllables();
      if (rate <= 0.01) { nextT = T(); return; }
      var horizon = T() + 0.12;
      if (nextT < T()) nextT = T();
      while (nextT < horizon) {
        nextT += -Math.log(1 - Math.random()) / rate;  // Poisson: irregular, like uncertainty
        var s = ac.createBufferSource(); s.buffer = nb;
        var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4;
        bp.frequency.value = crackleTone * (0.5 + Math.random());
        var g = ac.createGain(); var len = grainLen * (0.5 + Math.random());
        var pk = crackleGain * (0.4 + Math.random() * 0.6);
        g.gain.setValueAtTime(0, nextT); g.gain.linearRampToValueAtTime(pk, nextT + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, nextT + len);
        var pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
        s.connect(bp); bp.connect(g);
        if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan); pan.connect(crackleBus); } else g.connect(crackleBus);
        s.start(nextT, Math.random() * 1.5, len + 0.01);
      }
    }, 40);

    var muted = false, lastRole = null;

    /** Update the sound from a resolved parameter set (Whisper.resolve(...)). */
    function update(p, o) {
      o = o || {};
      muted = false;
      if (ac.state === 'suspended') ac.resume();
      var lean = o.lean || 0;
      var V = VOICES[p.role] || VOICES.user;
      var vol = Math.max(0, Math.min(1, p.volume));
      var u = p.uncertainty || 0, gr = p.grain || 0, k = p.collapse || 0;
      var dist = (p.distance || 0) * (1 - lean);
      var reg = p.register;

      // loudness: volume, then distance
      set(master.gain, muted ? 0 : (0.05 + 0.55 * Math.pow(vol, 0.8)) * (1 - 0.6 * dist), 0.1);

      // voiced vs unvoiced (register)
      var voiced = reg === 'full' ? V.voiced : 0;
      set(breath.gain, (p.role === 'user' ? (reg === 'whisper' ? 0.12 : 0) : reg === 'full' ? 0.08 + 0.15 * (1 - V.voiced) : reg === 'whisper' ? 0.8 : 0.5) * (1 - k * 0.3));
      if (p.role !== lastRole) { osc.type = V.type; chorus.forEach(function (c) { c.o.type = V.type; }); lastRole = p.role; }
      var hz = V.hz * (1 - 0.35 * k);
      set(osc.frequency, hz, 0.15); set(osc2.frequency, hz * 1.005, 0.15);
      // AI volume: 0 voices join at stability 0.5 (as drawn), up to 4 at 1; below 0.5 the voice thins out
      var st = p.stability == null ? 0.5 : p.stability;
      var nVoices = Math.max(0, (st - 0.5) * 8);
      chorus.forEach(function (c, ci) {
        set(c.o.frequency, hz * c.ratio, 0.15);
        set(chorusG[ci].gain, Math.max(0, Math.min(1, nVoices - ci)) * 0.6);
      });
      var human = p.role === 'user' && (reg === 'full' || reg === 'whisper') && p.shape !== 'square';
      hOn = human; hSoft = reg === 'whisper'; hShaky = u; hEffort = vol;
      set(hOut.gain, human ? 1 - 0.7 * dist : 0, 0.06);
      set(voice.gain, human ? 0 : voiced * 0.32 * (1 - gr * 0.6) * (0.35 + 1.3 * Math.min(st, 0.5)));
      if (human) chorusG.forEach(function (g) { set(g.gain, 0); });
      set(breathBP.Q, 0.9 + (0.5 - Math.min(st, 0.5)) * 3);   // fewer agreeing samples: thinner, narrower breath
      set(formant.frequency, V.formant * (0.7 + vol * 0.8));
      set(breathBP.frequency, reg === 'aside' ? 900 : 1400 + vol * 1600);
      set(wobDepth.gain, 4 + u * 70);
      wob.frequency.setTargetAtTime(4 + u * 5, T(), 0.2);

      // aside: muffled with a short echo
      set(wet.gain, reg === 'aside' ? 0.45 : 0.04);
      set(dry.gain, reg === 'aside' ? 0.7 : 1);

      // distance: lowpass
      set(far.frequency, 300 + 11000 * Math.pow(1 - dist, 2.2) * (reg === 'aside' ? 0.5 : 1), 0.12);

      // displacement: tremolo at the wave speed
      var depth = Math.min(0.9, (p.displacement || 0) * 0.75);
      set(tremDepth.gain, depth / 2); set(trem.gain, 1 - depth / 2);
      tremLfo.frequency.setTargetAtTime(Math.max(0.05, p.speed || 0.5), T(), 0.1);

      // grille: regular chopping
      var gd = (p.grille || 0) * 0.85;
      set(gateDepth.gain, gd / 2, 0.05); set(gate.gain, 1 - gd / 2, 0.05);

      // uncertainty + grain: crackle
      rate = u * 38 + gr * 30 + k * 25;
      crackleGain = 0.25 + gr * 0.25 + u * 0.2;
      grainLen = 0.018 - gr * 0.012;
      crackleTone = 1800 + gr * 4500;

      // collapse: rumble
      set(rumble.gain, k * k * 1.6, 0.2);
    }

    return {
      context: ac,
      output: outGain,   // connect to a MediaStreamDestination to record the sound with the video
      update: update,
      setMaster: function (v) { set(outGain.gain, v, 0.05); },
      mute: function (m) { muted = !!m; set(master.gain, 0, 0.05); if (muted) { hOn = false; set(hOut.gain, 0, 0.03); } },
      /** A short tick, e.g. when the user turns a line louder or quieter. */
      tick: function (up) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = up ? 1320 : 880; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, T()); g.gain.exponentialRampToValueAtTime(0.12, T() + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, T() + 0.08);
        o.connect(g); g.connect(outGain); o.start(); o.stop(T() + 0.1);
      },
      setPan: function (v) { if (outPan) set(outPan.pan, Math.max(-1, Math.min(1, v)), 0.05); },
      stop: function () { clearInterval(timer); if (shared) { try { outGain.disconnect(); if (outPan) outPan.disconnect(); } catch (e) {} } else ac.close(); }
    };
  }

  var api = { create: create, VOICES: VOICES };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.WhisperSound = api;
})(typeof self !== 'undefined' ? self : this);
