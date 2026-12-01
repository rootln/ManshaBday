/* =============================================================
   A Little World Made Just For You
   Everything you might want to change lives in CONFIG below.
   ============================================================= */

const CONFIG = {
  herName: 'Mansha',
  fromName: 'Ayush',

  // Background music.
  // Leave empty to use the built-in Happy Birthday music box (no file needed).
  // To use your own song, put an mp3 next to index.html and write its name, e.g. 'our-song.mp3'.
  musicFile: '',

  // Optional "Reply" button on the last screen (opens WhatsApp).
  // Country code + number, digits only, e.g. '919876543210'. Leave empty to hide the button.
  replyWhatsApp: '',
  replyMessage: 'I loved my little world ❤️',

  letter: {
    greeting: 'My dearest Mansha,',
    paragraphs: [
      'Happy birthday, my love. I tried to write this so many times, and every time the words felt too small for what you mean to me. So I built you a little world instead, soft and glowing, a bit like how life feels with you in it.',
      'Before you, my days were just days. Now they have a favourite part, and it is always you. Your voice at the end of a long day, the way your smile can turn any mood around, the way you make the most ordinary moments feel like something worth keeping.',
      'Thank you for your patience on my difficult days, for the kindness you give so freely, and for choosing me, again and again. I don’t say it enough, but I notice everything, and I am grateful for every little bit of you.',
      'Today is all about you. I hope this year brings you everything you have been wishing for, and I hope I get to stand right beside you for all of it: the big dreams, the lazy Sundays, and everything in between.',
    ],
    lastLine: 'Thank you for being born. Thank you for being mine.',
    closing: 'Forever yours,',
    signature: 'Ayush',
  },

  reasons: [
    'Your smile can turn my worst day around in seconds.',
    'You care for people with your whole heart.',
    'You make ordinary moments feel like memories.',
    'Your laugh is my favourite sound in the world.',
    'You believe in me, even when I forget to.',
    'You’re stronger than you know, and softer than you show.',
    'With you, I never have to pretend.',
    'You’re beautiful, and your heart is even more so.',
    'Talking to you feels like coming home.',
    'You’re you. Nothing in this world beats that.',
  ],

  // Put your pictures in a folder called "photos" next to index.html, then fill in:
  //   src     the file, e.g. 'photos/first-date.jpg'
  //   caption the short line written on the print
  //   note    a longer line shown under the string
  // Any photo left as src: '' shows a hand-drawn illustration instead.
  photos: [
    { src: '', caption: 'You, me and the moon', note: 'Every night feels softer with you in it.' },
    { src: '', caption: 'Slow mornings', note: 'Coffee tastes better when it’s ours.' },
    { src: '', caption: 'Chasing sunsets', note: 'My favourite view is still you.' },
    { src: '', caption: 'My heart, floating', note: 'You make everything feel lighter.' },
    { src: '', caption: 'Every season with you', note: 'Spring, rain or winter. Always you.' },
    { src: '', caption: 'Our city lights', note: 'A million lights, and I only see you.' },
  ],

  wishes: [
    'May this year be gentle with you and generous with joy.',
    'I wish you slow mornings, warm coffee and no alarms.',
    'May every dream you whisper this year find its way to you.',
    'I wish you laughter so loud your cheeks hurt.',
    'May you always see yourself the way I see you.',
    'I wish you adventures, big and small, with me beside you for all of them.',
    'May your heart stay this soft and this brave.',
    'And I wish you cake. A lot of cake.',
  ],
};

/* ============================================================= */

(() => {
  'use strict';

  /* ---------- Helpers ---------- */

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const TAU = Math.PI * 2;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

  const HEART_D = 'M12 20.6C12 20.6 3 14.7 3 8.7 3 6 5.1 4 7.6 4c1.8 0 3.4 1 4.4 2.6C13 5 14.6 4 16.4 4 18.9 4 21 6 21 8.7c0 6-9 11.9-9 11.9z';
  const SPARK_D = 'M12 0C12.9 7.4 16.6 11.1 24 12 16.6 12.9 12.9 16.6 12 24 11.1 16.6 7.4 12.9 0 12 7.4 11.1 11.1 7.4 12 0Z';
  const HEART = new Path2D(HEART_D);
  const SPARK = new Path2D(SPARK_D);

  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  // Where an interaction came from: the pointer, or the element's centre for keyboard use.
  function originOf(e, el) {
    if (e && e.detail > 0 && typeof e.clientX === 'number' && (e.clientX || e.clientY)) return { x: e.clientX, y: e.clientY };
    return centerOf(el);
  }

  $$('[data-her]').forEach(el => { el.textContent = CONFIG.herName; });
  $$('[data-him]').forEach(el => { el.textContent = CONFIG.fromName; });

  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(msg, ms = 3000) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), ms);
  }

  /* =============================================================
     Sound: Happy Birthday on a music box, arranged in code
     ============================================================= */

  const Sound = (() => {
    let ctx = null, master, music, sfxBus, noiseBuf, bus = null;
    let timer = 0, loopStart = 0, loopN = 0, muted = false, fileAudio = null, grand = false, started = false, lastBoom = 0, lastKey = 0;
    const BPM = 84, BEAT = 60 / BPM, LOOP = 24 * BEAT;
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

    // Happy Birthday (traditional, public domain) in C, 3/4. [beat, midi, length in beats]
    // The loop starts on "birth"; the "Hap-py" pickup closes the previous loop.
    const MEL = [
      [0, 69, 1], [1, 67, 1], [2, 72, 1],
      [3, 71, 2], [5, 67, .75], [5.75, 67, .25],
      [6, 69, 1], [7, 67, 1], [8, 74, 1],
      [9, 72, 2], [11, 67, .75], [11.75, 67, .25],
      [12, 79, 1], [13, 76, 1], [14, 72, 1],
      [15, 71, 1], [16, 69, 1], [17, 77, .75], [17.75, 77, .25],
      [18, 76, 1], [19, 72, 1], [20, 74, 1],
      [21, 72, 2], [23, 67, .75], [23.75, 67, .25],
    ];
    // One chord per bar (bar 7 turns to G7 on its last beat).
    const BARS = [
      { bass: 48, ch: [60, 64, 67] },
      { bass: 43, ch: [59, 62, 67] },
      { bass: 43, ch: [59, 62, 65] },
      { bass: 48, ch: [60, 64, 67] },
      { bass: 48, ch: [58, 64, 67] },
      { bass: 41, ch: [60, 65, 69] },
      { bass: 43, ch: [60, 64, 67], ch3: [59, 62, 65] },
      { bass: 48, ch: [60, 64, 67] },
    ];
    const SCALE = [0, 2, 4, 5, 7, 9, 11];
    function thirdBelow(m) {
      const pc = ((m % 12) + 12) % 12, d = SCALE.indexOf(pc);
      if (d < 0) return m - 3;
      return m - ((pc - SCALE[(d + 5) % 7] + 12) % 12);
    }

    function impulse(seconds, decay) {
      const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
      return buf;
    }

    function ensure() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .3;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : .95;
      master.connect(comp); comp.connect(ctx.destination);
      const verb = ctx.createConvolver();
      verb.buffer = impulse(3.4, 2.8);
      const wet = ctx.createGain(); wet.gain.value = .42;
      verb.connect(wet); wet.connect(master);
      music = ctx.createGain(); music.gain.value = .78;
      music.connect(master); music.connect(verb);
      sfxBus = ctx.createGain(); sfxBus.gain.value = .6;
      sfxBus.connect(master); sfxBus.connect(verb);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      return ctx;
    }

    // A music-box tine: sine fundamental, a soft octave and a short metallic strike.
    function bell(freq, t, vel, dest, len = 2.2) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vel, t + .006);
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
      g.connect(dest);
      const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq; o1.connect(g);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(.3, t); g2.gain.exponentialRampToValueAtTime(.001, t + len * .45); g2.connect(g);
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2; o2.connect(g2);
      const g3 = ctx.createGain(); g3.gain.setValueAtTime(.09, t); g3.gain.exponentialRampToValueAtTime(.0001, t + .2); g3.connect(g);
      const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = freq * 5.4; o3.connect(g3);
      for (const o of [o1, o2, o3]) { o.start(t); o.stop(t + len + .05); }
    }
    function soft(freq, t, vel, len, dest) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vel, t + .03);
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
      g.connect(dest);
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq; o.connect(g);
      o.start(t); o.stop(t + len + .05);
    }
    function pad(notes, t, len, vol, dest) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1000; lp.Q.value = .3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(1, len * .35));
      g.gain.setValueAtTime(vol, t + len * .8);
      g.gain.linearRampToValueAtTime(.0001, t + len + .8);
      lp.connect(g); g.connect(dest);
      for (const m of notes) {
        for (const cents of [-7, 7]) {
          const o = ctx.createOscillator(); o.type = 'triangle';
          o.frequency.value = mtof(m); o.detune.value = cents;
          o.connect(lp); o.start(t); o.stop(t + len + 1);
        }
      }
    }
    function noise(t, len, vol, opt = {}) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = opt.type || 'bandpass'; f.Q.value = opt.q || .9;
      if (opt.from) { f.frequency.setValueAtTime(opt.from, t); f.frequency.exponentialRampToValueAtTime(opt.to, t + len); }
      else f.frequency.value = opt.freq || 1200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + len * (opt.attack || .35));
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
      src.connect(f); f.connect(g); g.connect(sfxBus);
      src.start(t, Math.random() * 1.2); src.stop(t + len + .05);
    }

    // Loop A: melody over a waltz. Loop B: the same melody over flowing arpeggios.
    // After the candles: up a fourth, with a harmony line.
    function scheduleLoop(t0, n, dest) {
      const tr = grand ? 5 : 0;
      const arp = n % 2 === 1;
      const mv = grand ? .19 : .155;
      for (const [b, m, d] of MEL) {
        const t = t0 + b * BEAT;
        bell(mtof(m + 12 + tr), t, mv, dest, Math.max(1.7, d * BEAT * 2.4));
        bell(mtof(m + tr), t + .004, .04, dest, 1.5);
        if (grand) bell(mtof(thirdBelow(m) + 12 + tr), t + .008, .065, dest, 1.5);
      }
      BARS.forEach((bar, i) => {
        const tb = t0 + i * 3 * BEAT;
        soft(mtof(bar.bass + tr), tb, .12, 2.3, dest);
        soft(mtof(bar.bass + 12 + tr), tb, .035, 1.4, dest);
        pad(bar.ch.map(x => x + tr), tb, 3 * BEAT, grand ? .02 : .015, dest);
        if (!arp) {
          [1, 2].forEach(bt => {
            const ch = (bt === 2 && bar.ch3) ? bar.ch3 : bar.ch;
            ch.slice(1).forEach(m => bell(mtof(m + tr), tb + bt * BEAT, .028, dest, 1.1));
          });
        } else {
          for (let k = 0; k < 6; k++) {
            const ch = (k >= 4 && bar.ch3) ? bar.ch3 : bar.ch;
            const pat = [ch[0], ch[1], ch[2], ch[1], ch[0] + 12, ch[2]];
            bell(mtof(pat[k] + tr), tb + k * BEAT / 2, k === 0 ? .04 : .03, dest, 1.2);
          }
        }
      });
      [96, 91, 88, 84].forEach((m, k) => bell(mtof(m + tr), t0 + 22.4 * BEAT + k * .08, .02, dest, 1.5));
    }

    function startLoop() {
      if (!ctx) return;
      clearInterval(timer);
      if (bus) {
        const old = bus;
        old.gain.setTargetAtTime(0, ctx.currentTime, .25);
        setTimeout(() => { try { old.disconnect(); } catch (e) { /* already gone */ } }, 3000);
      }
      bus = ctx.createGain();
      bus.connect(music);
      const tr = grand ? 5 : 0;
      const t0 = ctx.currentTime + .3 + BEAT;
      bell(mtof(79 + tr), t0 - BEAT, .16, bus, 1.6);
      bell(mtof(79 + tr), t0 - .25 * BEAT, .16, bus, 1.4);
      loopStart = t0;
      loopN = 0;
      const myBus = bus;
      scheduleLoop(t0, 0, myBus);
      timer = setInterval(() => {
        if (ctx.currentTime > loopStart + LOOP - 1.6) {
          loopStart += LOOP;
          loopN++;
          scheduleLoop(loopStart, loopN, myBus);
        }
      }, 250);
    }

    function start() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (started) return;
      started = true;
      if (CONFIG.musicFile) {
        fileAudio = new Audio(CONFIG.musicFile);
        fileAudio.loop = true;
        fileAudio.volume = .7;
        fileAudio.muted = muted;
        const fallback = () => { if (fileAudio) { fileAudio.pause(); fileAudio = null; } startLoop(); };
        fileAudio.addEventListener('error', fallback, { once: true });
        const p = fileAudio.play();
        if (p && p.catch) p.catch(fallback);
        return;
      }
      startLoop();
    }

    function setMuted(m) {
      muted = m;
      if (ctx) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(m ? 0 : .95, ctx.currentTime, .08);
      }
      if (fileAudio) fileAudio.muted = m;
    }

    // The candles are out: a glissando, then the song again, brighter.
    function celebrate() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + .05;
      [72, 76, 79, 84, 88, 91, 96].forEach((m, k) => bell(mtof(m + 5), t + k * .06, .1, sfxBus, 2.2));
      if (fileAudio) return;
      grand = true;
      startLoop();
    }
    function relax() {
      if (!grand) return;
      grand = false;
      if (started && !fileAudio) startLoop();
    }

    function sfx(name) {
      if (!ctx || muted || ctx.state !== 'running') return;
      const t = ctx.currentTime + .01;
      switch (name) {
        case 'chime': [76, 81, 84, 88].forEach((m, i) => bell(mtof(m), t + i * .075, .12, sfxBus, 2.4)); break;
        case 'tink': bell(mtof(pick([84, 86, 88, 91, 93, 96])), t, .075, sfxBus, 1.1); break;
        case 'flip': bell(mtof(pick([79, 81, 84, 86, 88])), t, .085, sfxBus, 1.5); noise(t, .16, .03, { freq: 3200 }); break;
        case 'bloom': bell(mtof(pick([72, 76, 79, 81, 84])), t, .085, sfxBus, 1.8); bell(mtof(pick([88, 91])), t + .09, .04, sfxBus, 1.2); break;
        case 'develop': [84, 88, 91].forEach((m, i) => bell(mtof(m), t + i * .12, .05, sfxBus, 1.8)); break;
        case 'swish': noise(t, .4, .045, { from: 900, to: 3200, attack: .3 }); break;
        case 'key':
          if (t - lastKey < .04) return;
          lastKey = t;
          noise(t, .035, rand(.03, .05), { freq: rand(2400, 4200), q: 1.3, attack: .12 });
          break;
        case 'ding': bell(mtof(96), t, .045, sfxBus, 1.8); break;
        case 'pop': {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(240, t + .14);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
          o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + .22);
          break;
        }
        case 'whoosh': noise(t, .9, .04, { from: 500, to: 2400, attack: .45 }); break;
        case 'paper': noise(t, .45, .035, { freq: 4200, q: .6 }); noise(t + .2, .35, .025, { freq: 3600, q: .6 }); break;
        case 'puff': noise(t, .45, .2, { type: 'lowpass', from: 1500, to: 300, attack: .12 }); break;
        case 'launch': noise(t, .7, .016, { from: 700, to: 2400, attack: .6 }); break;
        case 'boom': {
          if (t - lastBoom < .12) return;
          lastBoom = t;
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .4);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.11, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .5);
          o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + .55);
          for (let i = 0; i < 8; i++) noise(t + .08 + i * rand(.03, .07), .05, rand(.008, .018), { type: 'highpass', freq: rand(3000, 6000), attack: .2 });
          break;
        }
        default: break;
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) { ctx.suspend(); if (fileAudio) fileAudio.pause(); }
      else { ctx.resume(); if (fileAudio) fileAudio.play().catch(() => {}); }
    });

    return { start, setMuted, sfx, celebrate, relax, get muted() { return muted; }, context: () => ensure() };
  })();

  /* =============================================================
     Canvas sprites
     ============================================================= */

  function fitCanvas(c, maxDpr) {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = window.innerWidth, h = window.innerHeight;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    return { w, h, dpr };
  }
  function makeSprite(px, draw) {
    const r = 2;
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(px * r);
    const g = c.getContext('2d');
    g.scale(r, r);
    draw(g, px);
    return c;
  }
  function glowSprite(core, col) {
    return makeSprite(48, (g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, rgba(core, 1));
      gr.addColorStop(.16, rgba(col, .95));
      gr.addColorStop(.42, rgba(col, .3));
      gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, s, s);
    });
  }
  const HEART_SPRITE_RATIO = 64 / 27.9;
  function heartSprite(col, blur) {
    return makeSprite(64, (g, s) => {
      if (blur) { g.shadowColor = rgba(col, .95); g.shadowBlur = blur; }
      g.translate(s / 2, s / 2);
      g.scale(1.55, 1.55);
      g.translate(-12, -12.3);
      g.fillStyle = rgba(col, 1);
      g.fill(HEART);
    });
  }
  function sparkSprite(col) {
    return makeSprite(48, (g, s) => {
      g.shadowColor = rgba(col, 1);
      g.shadowBlur = 14;
      g.translate(s / 2, s / 2);
      g.scale(.78, .78);
      g.translate(-12, -12);
      g.fillStyle = '#FFFFFF';
      g.fill(SPARK);
    });
  }

  /* =============================================================
     Clouds: a pink sky drawn on the GPU.
     Cloud shader adapted from Aceternity UI's CloudShader.
     ============================================================= */

  const Clouds = (() => {
    const canvas = $('#clouds');
    const off = { ok: false, draw() {}, resize() {}, setMood() {}, gust() {} };
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    } catch (e) { gl = null; }
    const fail = () => { document.documentElement.classList.add('no-webgl'); return off; };
    if (!gl) return fail();

    const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;
    const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform float u_count;
uniform float u_sun;
uniform vec3 u_cloud;
uniform vec3 u_skyTop;
uniform vec3 u_skyBottom;
const mat2 R = mat2(0.80, 0.60, -0.60, 0.80);
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 26737.367); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i); float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0)); float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0; float amp = 0.5;
  for (int i = 0; i < 4; i++) { sum += amp * vnoise(p); p = R * p * 2.03 + 19.19; amp *= 0.5; }
  return sum;
}
float billow(vec2 p) {
  float sum = 0.0; float amp = 0.5;
  for (int i = 0; i < 5; i++) { sum += amp * (1.0 - abs(2.0 * vnoise(p) - 1.0)); p = R * p * 2.11 + 13.37; amp *= 0.5; }
  return sum;
}
float cloudDensity(vec2 p, vec2 c, vec2 r, float seed, float t) {
  vec2 q = p - c;
  float ry = q.y > 0.0 ? r.y : r.y * 0.42;
  float env = 1.0 - length(vec2(q.x / r.x, q.y / ry));
  if (env < -0.35) return 0.0;
  vec2 dp = q * (2.4 / r.x) + seed;
  dp += 0.6 * vec2(fbm(dp * 1.4 + t * 0.04), fbm(dp * 1.4 + 7.7 - t * 0.03));
  float detail = billow(dp * 1.6);
  return env + (detail - 0.62) * 0.62;
}
vec3 shadeCloud(vec3 color, vec3 sky, vec2 p, vec2 c, vec2 r, float seed, float t, float dist) {
  float d = cloudDensity(p, c, r, seed, t);
  if (d < 0.02) return color;
  float dUp = cloudDensity(p + vec2(0.0, r.y * 0.55), c, r, seed, t);
  float occl = clamp((dUp - d) * 1.1 + d * 0.55, 0.0, 1.0);
  vec3 lit = u_cloud * 1.04;
  vec3 shadow = mix(u_cloud * 0.66, sky, 0.42);
  vec3 cloudCol = mix(lit, shadow, occl * 0.8);
  float alpha = smoothstep(0.02, 0.38, d);
  float rim = smoothstep(0.02, 0.14, d) * (1.0 - smoothstep(0.14, 0.40, d));
  cloudCol += rim * 0.10;
  cloudCol = mix(cloudCol, sky, dist * 0.35);
  alpha *= mix(1.0, 0.8, dist);
  return mix(color, cloudCol, alpha);
}
vec3 cloudPass(vec3 color, vec3 sky, vec2 p, float aspect, float t, float spd, float phase, float y, vec2 r, float seed, float dist) {
  float cx = mix(-r.x - 0.25, aspect + r.x + 0.25, fract(t * spd + phase));
  float cy = y + sin(t * 0.05 + phase * 6.2831) * 0.012;
  return shadeCloud(color, sky, p, vec2(cx, cy), r, seed, t, dist);
}
void main() {
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(v_uv.x * aspect, v_uv.y);
  float t = u_time;
  vec3 sky = mix(u_skyBottom, u_skyTop, v_uv.y);
  vec3 color = sky;
  color = mix(color, u_skyBottom * 1.06, smoothstep(0.35, 0.0, v_uv.y) * 0.5);
  vec2 sunPos = vec2(aspect * 0.78, 0.92);
  float sunDist = length(p - sunPos);
  color += vec3(1.0, 0.95, 0.86) * exp(-sunDist * sunDist * 5.0) * u_sun;
  float cirrusBand = smoothstep(0.55, 0.8, v_uv.y) * (1.0 - smoothstep(0.9, 1.0, v_uv.y));
  if (cirrusBand > 0.01) {
    float streak = fbm(vec2(p.x * 1.6 - t * 0.006, p.y * 12.0));
    float wisp = smoothstep(0.52, 0.78, streak) * cirrusBand;
    color = mix(color, u_cloud * 0.98, wisp * 0.35);
  }
  if (u_count > 5.5) color = cloudPass(color, sky, p, aspect, t, 0.006, 0.10, 0.84, vec2(0.20, 0.10), 43.7, 1.0);
  if (u_count > 4.5) color = cloudPass(color, sky, p, aspect, t, 0.008, 0.62, 0.73, vec2(0.24, 0.12), 71.3, 0.85);
  if (u_count > 3.5) color = cloudPass(color, sky, p, aspect, t, 0.011, 0.33, 0.60, vec2(0.34, 0.16), 17.3, 0.55);
  if (u_count > 2.5) color = cloudPass(color, sky, p, aspect, t, 0.013, 0.80, 0.47, vec2(0.30, 0.15), 29.9, 0.45);
  if (u_count > 1.5) color = cloudPass(color, sky, p, aspect, t, 0.016, 0.05, 0.35, vec2(0.46, 0.20), 91.1, 0.15);
  color = cloudPass(color, sky, p, aspect, t, 0.020, 0.48, 0.20, vec2(0.56, 0.24), 57.2, 0.0);
  gl_FragColor = vec4(color, 1.0);
}`;
    function compile(type, src) {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
      return s;
    }
    const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return fail();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'a_pos');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return fail();
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(prog, n);
    const loc = { res: U('u_res'), time: U('u_time'), count: U('u_count'), sun: U('u_sun'), cloud: U('u_cloud'), top: U('u_skyTop'), bottom: U('u_skyBottom') };

    const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
    const MOODS = {
      dawn: { top: hex('#C596C6'), bottom: hex('#F2C3D6'), cloud: hex('#FFF4F8'), sun: .34 },
      day: { top: hex('#D3A6CF'), bottom: hex('#F7D3E1'), cloud: hex('#FFF7FA'), sun: .3 },
      dusk: { top: hex('#3A2550'), bottom: hex('#E392B0'), cloud: hex('#F6C3D4'), sun: .16 },
    };
    const cur = { top: MOODS.dawn.top.slice(), bottom: MOODS.dawn.bottom.slice(), cloud: MOODS.dawn.cloud.slice(), sun: MOODS.dawn.sun };
    let target = MOODS.dawn, t = rand(14, 40), speed = 1, skip = 0, lost = false, first = true;
    const SCALE = coarsePointer ? .45 : .6;

    function resize() {
      if (lost) return;
      const w = Math.max(1, Math.round(window.innerWidth * SCALE));
      const h = Math.max(1, Math.round(window.innerHeight * SCALE));
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(loc.res, w, h);
    }
    function draw(dt) {
      if (lost) return;
      speed += (1 - speed) * Math.min(1, dt * 1.4);
      if (!reduceMotion) t += dt * speed;
      const k = Math.min(1, dt * 1.1);
      for (const key of ['top', 'bottom', 'cloud']) for (let i = 0; i < 3; i++) cur[key][i] += (target[key][i] - cur[key][i]) * k;
      cur.sun += (target.sun - cur.sun) * k;
      if (coarsePointer && !first && (skip++ & 1)) return; // half rate on phones; clouds move slowly
      gl.uniform1f(loc.time, t);
      gl.uniform1f(loc.count, 5);
      gl.uniform1f(loc.sun, cur.sun);
      gl.uniform3fv(loc.cloud, cur.cloud);
      gl.uniform3fv(loc.top, cur.top);
      gl.uniform3fv(loc.bottom, cur.bottom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (first) { first = false; canvas.classList.add('is-ready'); }
    }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; document.documentElement.classList.add('no-webgl'); });
    return { ok: true, draw, resize, setMood(m) { target = MOODS[m] || MOODS.day; }, gust(v = 6) { speed = Math.max(speed, v); } };
  })();

  /* =============================================================
     Sky: very subtle stars and a few drifting hearts
     ============================================================= */

  const Sky = (() => {
    const c = $('#sky'), x = c.getContext('2d');
    let W = 0, H = 0, dpr = 1, stars = [], hearts = [], shoot = null, nextShoot = 6, glow = .75, glowTo = .75;
    const HCOL = [[243, 182, 201], [229, 143, 168], [255, 255, 255], [247, 201, 214], [214, 170, 226]];
    const hSoft = HCOL.map(cl => heartSprite(cl, 18));
    const hSharp = HCOL.map(cl => heartSprite(cl, 0));
    const star = glowSprite([255, 255, 255], [255, 236, 246]);
    const spark = sparkSprite([255, 222, 165]);

    function heart(initial) {
      const depth = Math.random();
      return {
        x: rand(0, W), y: initial ? rand(0, H) : H + rand(20, 90),
        s: 6 + depth * 16, v: .1 + depth * .3, sway: rand(8, 24), ph: rand(0, TAU), fr: rand(.4, .9),
        rot: rand(-.35, .35), a: .1 + depth * .26, i: Math.floor(Math.random() * HCOL.length), soft: depth < .5,
      };
    }
    function populate() {
      const k = reduceMotion ? .5 : 1;
      stars = Array.from({ length: Math.round(clamp(W * H / 12000, 24, 110) * k) }, () => ({
        x: rand(0, W), y: Math.pow(Math.random(), 1.7) * H * .8,
        r: rand(.5, 1.4), ph: rand(0, TAU), sp: rand(.35, 1.1), spark: Math.random() < .1,
      }));
      hearts = Array.from({ length: Math.round((W < 640 ? 8 : 14) * k) }, () => heart(true));
    }
    function resize() { ({ w: W, h: H, dpr } = fitCanvas(c, 1.75)); populate(); }

    function draw(t, dt) {
      const f = dt * 60;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, H);
      glow += (glowTo - glow) * Math.min(1, dt);

      for (const s of stars) {
        const tw = .5 + .5 * Math.sin(t * s.sp + s.ph);
        const fade = 1 - s.y / H;
        x.globalAlpha = clamp(tw * tw * fade * glow, 0, 1);
        const size = s.spark ? s.r * 8 * (.6 + tw * .5) : s.r * 6;
        x.drawImage(s.spark ? spark : star, s.x - size / 2, s.y - size / 2, size, size);
      }

      nextShoot -= dt;
      if (!shoot && nextShoot <= 0 && !reduceMotion) {
        shoot = { x: rand(W * .05, W * .6), y: rand(H * .04, H * .26), vx: rand(7, 10), vy: rand(2.2, 3.4), life: 0, max: rand(.75, 1.05) };
        nextShoot = rand(9, 18);
      }
      if (shoot) {
        shoot.life += dt; shoot.x += shoot.vx * f; shoot.y += shoot.vy * f;
        const p = shoot.life / shoot.max, a = Math.sin(Math.min(1, p) * Math.PI) * glow;
        const m = Math.hypot(shoot.vx, shoot.vy), nx = shoot.vx / m, ny = shoot.vy / m, len = 110;
        const g = x.createLinearGradient(shoot.x, shoot.y, shoot.x - nx * len, shoot.y - ny * len);
        g.addColorStop(0, `rgba(255,255,255,${(.9 * a).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 1.4; x.lineCap = 'round';
        x.beginPath(); x.moveTo(shoot.x, shoot.y); x.lineTo(shoot.x - nx * len, shoot.y - ny * len); x.stroke();
        x.globalAlpha = a; x.drawImage(star, shoot.x - 9, shoot.y - 9, 18, 18);
        if (p >= 1) shoot = null;
      }

      for (let i = 0; i < hearts.length; i++) {
        const h = hearts[i];
        h.y -= h.v * f; h.ph += dt * h.fr;
        if (h.y < -40) { hearts[i] = heart(false); continue; }
        x.globalAlpha = h.a * clamp(h.y / (H * .25), 0, 1);
        const S = h.s * HEART_SPRITE_RATIO;
        x.save();
        x.translate(h.x + Math.sin(h.ph) * h.sway, h.y);
        x.rotate(h.rot + Math.sin(h.ph * .7) * .15);
        x.drawImage((h.soft ? hSoft : hSharp)[h.i], -S / 2, -S / 2, S, S);
        x.restore();
      }
      x.globalAlpha = 1;
    }
    return { resize, draw, setMood(m) { glowTo = m === 'dusk' ? 1 : m === 'dawn' ? .75 : .5; } };
  })();

  /* =============================================================
     FX: stardust, sparkles, heart bursts, confetti, fireworks
     ============================================================= */

  const FX = (() => {
    const c = $('#fx'), x = c.getContext('2d');
    let W = 0, H = 0, dpr = 1, dirty = false, showUntil = 0, nextLaunch = 0;
    const P = [], R = [];
    const MAX = Math.round((Math.min(window.innerWidth, window.innerHeight) < 600 ? 480 : 950) * (reduceMotion ? .4 : 1));
    const DUST = [[255, 214, 140], [255, 240, 246], [247, 168, 194], [229, 120, 157], [255, 208, 222], [214, 170, 226]];
    const dustS = DUST.map(cl => glowSprite([255, 255, 255], cl));
    const sparkS = DUST.map(cl => sparkSprite(cl));
    const HCOL = [[229, 120, 157], [243, 182, 201], [208, 98, 138], [255, 255, 255], [255, 196, 214]];
    const heartS = HCOL.map(cl => heartSprite(cl, 0));
    const CONF = ['#F3B6C9', '#E07A9C', '#FFF7F9', '#F4D7A1', '#D9C2EE', '#B8496F'];
    const FW = [[255, 150, 190], [255, 226, 170], [255, 255, 255], [230, 190, 255], [255, 120, 160]];
    const fwS = FW.map(cl => glowSprite([255, 255, 255], cl));

    function add(p) {
      if (P.length >= MAX) P.splice(0, P.length - MAX + 1);
      P.push(p);
    }
    function resize() { ({ w: W, h: H, dpr } = fitCanvas(c, 2)); }

    function dust(px, py, n = 1) {
      for (let i = 0; i < n; i++) {
        const sp = Math.random() < .24;
        add({ k: sp ? 'spark' : 'dust', x: px + rand(-4, 4), y: py + rand(-4, 4), vx: rand(-.5, .5), vy: rand(-.4, .5), g: .012, d: .97,
          life: 0, max: rand(.5, 1.1), s: sp ? rand(5, 9) : rand(5, 11), i: Math.floor(rand(0, DUST.length)), rot: rand(0, TAU), vr: rand(-.08, .08) });
      }
    }
    function sparkles(px, py, n = 12, power = 1) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), v = rand(1.2, 4.2) * power;
        add({ k: 'spark', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .03, d: .93,
          life: 0, max: rand(.6, 1.1), s: rand(6, 12), i: Math.floor(rand(0, DUST.length)), rot: rand(0, TAU), vr: rand(-.1, .1) });
      }
    }
    function hearts(px, py, n = 24, power = 1) {
      for (let i = 0; i < n; i++) {
        const a = rand(-Math.PI * .95, -Math.PI * .05), v = rand(2.5, 8) * power;
        add({ k: 'heart', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .09, d: .975,
          life: 0, max: rand(1.4, 2.4), s: rand(10, 22), i: Math.floor(rand(0, HCOL.length)), rot: rand(-.5, .5), vr: rand(-.05, .05) });
      }
    }
    function rise(px, py, n = 12) {
      for (let i = 0; i < n; i++) {
        add({ k: 'heart', x: px + rand(-22, 22), y: py + rand(-10, 10), vx: rand(-1.3, 1.3), vy: rand(-3.8, -1.7), g: -.008, d: .995,
          life: 0, max: rand(2.2, 3.4), s: rand(12, 26), i: Math.floor(rand(0, HCOL.length)), rot: rand(-.4, .4), vr: rand(-.02, .02), sway: rand(.6, 1.6), ph: rand(0, TAU) });
      }
    }
    function confetti(px, py, n = 50) {
      for (let i = 0; i < n; i++) {
        const a = rand(-Math.PI * .92, -Math.PI * .08), v = rand(4, 11);
        add({ k: 'conf', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .16, d: .965,
          life: 0, max: rand(2, 3.2), w: rand(5, 9), h: rand(8, 14), col: pick(CONF), rot: rand(0, TAU), vr: rand(-.25, .25), ph: rand(0, TAU) });
      }
    }
    function rain(n = 60) {
      for (let i = 0; i < n; i++) {
        add({ k: 'conf', x: rand(0, W), y: rand(-H * .5, -10), vx: rand(-1, 1), vy: rand(1, 3), g: .05, d: .99,
          life: 0, max: rand(3.8, 5.2), w: rand(5, 9), h: rand(8, 14), col: pick(CONF), rot: rand(0, TAU), vr: rand(-.2, .2), ph: rand(0, TAU) });
      }
    }
    function explode(px, py) {
      Sound.sfx('boom');
      const heartShape = Math.random() < .6;
      const ci = Math.floor(rand(0, FW.length));
      const n = heartShape ? 66 : 58;
      const power = rand(.9, 1.2) * clamp(W / 900, .72, 1.15);
      for (let i = 0; i < n; i++) {
        let vx, vy;
        if (heartShape) {
          const t = (i / n) * TAU;
          vx = 16 * Math.pow(Math.sin(t), 3) * .25 * power;
          vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * .25 * power;
        } else {
          const a = (i / n) * TAU + rand(-.05, .05), v = rand(3.2, 4.6) * power;
          vx = Math.cos(a) * v; vy = Math.sin(a) * v;
        }
        add({ k: 'fw', x: px, y: py, px, py, vx, vy, g: .045, d: .965, life: 0, max: rand(1.3, 1.9), s: rand(2, 3.2), i: Math.random() < .2 ? (ci + 1) % FW.length : ci });
      }
      for (let i = 0; i < 16; i++) {
        const a = rand(0, TAU), v = rand(.4, 2.2);
        add({ k: 'spark', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .02, d: .97, life: 0, max: rand(1.6, 2.6), s: rand(5, 9), i: 0, rot: rand(0, TAU), vr: rand(-.1, .1) });
      }
    }
    function launch() {
      R.push({ x: rand(W * .14, W * .86), y: H + 10, vx: rand(-.8, .8), vy: -rand(10, 13.2) * Math.sqrt(H / 850), ty: rand(H * .12, H * .4) });
      Sound.sfx('launch');
    }
    function show(sec = 8) { showUntil = performance.now() + sec * 1000; nextLaunch = 0; }

    function draw(dt, now) {
      const f = dt * 60;
      if (showUntil && now < showUntil && now >= nextLaunch) {
        launch();
        nextLaunch = now + rand(340, 760) * (W < 640 ? 1.25 : 1);
      }
      if (!P.length && !R.length) {
        if (dirty) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); dirty = false; }
        return;
      }
      dirty = true;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, H);

      x.globalCompositeOperation = 'lighter';
      for (let i = R.length - 1; i >= 0; i--) {
        const r = R[i];
        r.vy += .12 * f; r.x += r.vx * f; r.y += r.vy * f;
        x.globalAlpha = .95;
        x.drawImage(fwS[1], r.x - 8, r.y - 8, 16, 16);
        if (Math.random() < .7) add({ k: 'spark', x: r.x, y: r.y + 4, vx: rand(-.3, .3), vy: rand(.5, 1.5), g: .02, d: .95, life: 0, max: rand(.3, .6), s: rand(4, 7), i: 0, rot: 0, vr: 0 });
        if (r.vy >= -1.2 || r.y <= r.ty) { explode(r.x, r.y); R.splice(i, 1); }
      }

      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.life += dt;
        if (p.life >= p.max) { P.splice(i, 1); continue; }
        const k = p.life / p.max;
        if (p.k === 'fw') { p.px = p.x; p.py = p.y; }
        p.vx *= Math.pow(p.d, f);
        p.vy = p.vy * Math.pow(p.d, f) + p.g * f;
        if (p.sway) p.vx += Math.sin(p.life * 3 + p.ph) * .04 * p.sway * f;
        p.x += p.vx * f; p.y += p.vy * f; p.rot += (p.vr || 0) * f;
        switch (p.k) {
          case 'dust': {
            x.globalCompositeOperation = 'source-over';
            x.globalAlpha = (1 - k) * .95;
            const s = p.s * (1 - k * .5);
            x.drawImage(dustS[p.i], p.x - s, p.y - s, s * 2, s * 2);
            break;
          }
          case 'spark': {
            x.globalCompositeOperation = 'source-over';
            x.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.1 + .08));
            const s = p.s * (1 - k * .4);
            x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
            x.drawImage(sparkS[p.i], -s, -s, s * 2, s * 2);
            x.restore();
            break;
          }
          case 'heart': {
            x.globalCompositeOperation = 'source-over';
            x.globalAlpha = k < .08 ? k / .08 : 1 - Math.pow(k, 3);
            const s = p.s * HEART_SPRITE_RATIO;
            x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
            x.drawImage(heartS[p.i], -s / 2, -s / 2, s, s);
            x.restore();
            break;
          }
          case 'conf': {
            x.globalCompositeOperation = 'source-over';
            x.globalAlpha = 1 - Math.pow(k, 4);
            x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.scale(Math.sin(p.life * 8 + p.ph), 1);
            x.fillStyle = p.col; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            x.restore();
            break;
          }
          case 'fw': {
            x.globalCompositeOperation = 'lighter';
            const a = 1 - k;
            x.globalAlpha = a;
            x.strokeStyle = rgba(FW[p.i], a * .85); x.lineWidth = p.s; x.lineCap = 'round';
            x.beginPath(); x.moveTo(p.px, p.py); x.lineTo(p.x, p.y); x.stroke();
            const s = p.s * 4;
            x.drawImage(fwS[p.i], p.x - s, p.y - s, s * 2, s * 2);
            break;
          }
          default: break;
        }
      }
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
    }
    return { resize, draw, dust, sparkles, hearts, rise, confetti, rain, show };
  })();

  /* =============================================================
     Star cursor with a stardust trail (the trail works on touch too)
     ============================================================= */

  const Pointer = (() => {
    const el = $('#cursor');
    let tx = -200, ty = -200, cx = -200, cy = -200, lx = null, ly = null, shown = false;
    if (finePointer) document.documentElement.classList.add('has-cursor');
    window.addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      if (lx !== null) {
        const d = Math.hypot(tx - lx, ty - ly);
        const n = Math.min(6, Math.floor(d / 7));
        for (let i = 1; i <= n; i++) FX.dust(lx + (tx - lx) * i / n, ly + (ty - ly) * i / n, 1);
      }
      lx = tx; ly = ty;
      if (finePointer && !shown) { shown = true; el.classList.add('is-on'); cx = tx; cy = ty; }
    }, { passive: true });
    window.addEventListener('pointerdown', e => {
      el.classList.add('is-down');
      if (e.pointerType !== 'mouse') { lx = e.clientX; ly = e.clientY; }
      FX.sparkles(e.clientX, e.clientY, 5, .6);
    }, { passive: true });
    window.addEventListener('pointerup', e => {
      el.classList.remove('is-down');
      if (e.pointerType !== 'mouse') lx = null;
    }, { passive: true });
    document.addEventListener('pointerover', e => {
      const t = e.target;
      el.classList.toggle('is-hover', !!(t && t.closest && t.closest('button, a, .ground, .rcard, .pl-card')));
    });
    document.documentElement.addEventListener('pointerleave', () => { el.classList.remove('is-on'); shown = false; lx = null; });
    function update() {
      if (!finePointer) return;
      cx += (tx - cx) * .38; cy += (ty - cy) * .38;
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    }
    return { update };
  })();

  // A little nod: double-tap any empty space for a burst of hearts.
  let lastTap = { t: 0, x: 0, y: 0 };
  window.addEventListener('pointerup', e => {
    if (e.target.closest && e.target.closest('button, a, .ground, .overlay, .rcard, .pl-root, .paper')) return;
    const now = performance.now();
    if (now - lastTap.t < 330 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
      FX.hearts(e.clientX, e.clientY, 18, .8);
      Sound.sfx('tink');
      lastTap.t = 0;
    } else {
      lastTap = { t: now, x: e.clientX, y: e.clientY };
    }
  });

  /* =============================================================
     Overlays
     ============================================================= */

  const Modal = (() => {
    let openEl = null, lastFocus = null, onClose = null;
    function open(el, focusEl, cb) {
      if (openEl) close();
      lastFocus = document.activeElement;
      openEl = el;
      onClose = cb || null;
      el.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
      setTimeout(() => { if (focusEl) focusEl.focus({ preventScroll: true }); }, 80);
    }
    function close() {
      if (!openEl) return;
      const el = openEl, cb = onClose;
      openEl = null; onClose = null;
      el.classList.remove('is-open');
      setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; }, 520);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      if (cb) cb();
    }
    $$('.overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) close(); }));
    return { open, close, get current() { return openEl; } };
  })();

  /* =============================================================
     Scenes and transitions
     ============================================================= */

  const scenes = $$('.scene');
  const ids = scenes.map(s => s.id);
  const NAMES = ['Welcome', 'The gift', 'The letter', 'Reasons', 'Our moments', 'Roses and wishes', 'Make a wish'];
  const MOOD = { welcome: 'dawn', finale: 'dusk' };
  const visited = new Set([0]);
  const enter = {};
  const leave = {};
  let current = 0, busy = false;
  scenes.forEach((s, i) => { if (i !== 0) s.inert = true; });

  const progress = $('#progress');
  ids.forEach((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', NAMES[i] || id);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg>';
    b.addEventListener('click', e => {
      if (i === current) return;
      if (visited.has(i)) go(i, originOf(e, b));
      else toast('Keep going, you’re almost there');
    });
    progress.append(b);
  });
  function paintProgress() {
    $$('button', progress).forEach((b, i) => {
      b.classList.toggle('is-visited', visited.has(i));
      b.classList.toggle('is-current', i === current);
      if (i === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    $('#btn-back').classList.toggle('is-hidden', current === 0);
  }
  paintProgress();

  function setMood(id) {
    const m = MOOD[id] || 'day';
    document.body.dataset.mood = m;
    Clouds.setMood(m);
    Sky.setMood(m);
  }

  // The old scene drifts up and fades while the sky picks up speed; the new one rises in behind it.
  async function go(i, origin) {
    if (busy || i === current || i < 0 || i >= scenes.length) return;
    busy = true;
    const from = scenes[current], to = scenes[i];
    Sound.sfx('whoosh');
    Clouds.gust(7);
    if (origin) FX.sparkles(origin.x, origin.y, 10, .9);
    if (leave[ids[current]]) leave[ids[current]]();
    from.classList.add('is-leaving');
    from.classList.remove('is-active');
    from.inert = true;
    await sleep(reduceMotion ? 0 : 360);

    current = i;
    visited.add(i);
    to.inert = false;
    to.scrollTop = 0;
    to.classList.add('is-active');
    document.body.dataset.scene = ids[i];
    setMood(ids[i]);
    paintProgress();
    if (enter[ids[i]]) enter[ids[i]]();
    setTimeout(() => from.classList.remove('is-leaving'), 320);
    await sleep(reduceMotion ? 0 : 260);
    busy = false;
    const hd = to.querySelector('h1, h2');
    if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
  }

  function unlock(id) {
    const b = $(`#${id} [data-go="next"]`);
    if (!b) return;
    b.disabled = false;
    b.classList.remove('is-locked');
    b.classList.add('is-calling');
  }
  function lock(id) {
    const b = $(`#${id} [data-go="next"]`);
    if (!b) return;
    b.disabled = true;
    b.classList.add('is-locked');
    b.classList.remove('is-calling');
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go="next"]');
    if (b && !b.disabled) go(current + 1, originOf(e, b));
  });
  $('#btn-back').addEventListener('click', e => go(current - 1, originOf(e, $('#btn-back'))));

  const soundBtn = $('#btn-sound');
  soundBtn.addEventListener('click', () => {
    const m = !Sound.muted;
    Sound.setMuted(m);
    soundBtn.classList.toggle('is-muted', m);
    soundBtn.setAttribute('aria-pressed', String(m));
    soundBtn.setAttribute('aria-label', m ? 'Turn music on' : 'Mute music');
    toast(m ? 'Music off' : 'Music on', 1600);
  });

  document.addEventListener('keydown', e => {
    if (Modal.current) {
      if (e.key === 'Escape') Modal.close();
      if (Modal.current && Modal.current.id === 'lightbox') {
        if (e.key === 'ArrowRight') stepPhoto(1);
        if (e.key === 'ArrowLeft') stepPhoto(-1);
      }
      return;
    }
    if (busy || !document.body.classList.contains('started')) return;
    if (e.key === 'ArrowRight') {
      const nb = scenes[current].querySelector('[data-go="next"]');
      if (nb && !nb.disabled) go(current + 1);
    } else if (e.key === 'ArrowLeft' && current > 0) {
      go(current - 1);
    }
  });

  /* =============================================================
     1. Welcome
     ============================================================= */

  function buildConstellation() {
    const svg = $('#constellation');
    const N = 14, pts = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * TAU;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([150 + hx * 8 + rand(-3, 3), 112 + hy * 8 + rand(-3, 3)]);
    }
    const d = 'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L') + ' Z';
    const extra = [[30, 40], [266, 34], [20, 170], [282, 150], [66, 238], [236, 244], [150, 10], [198, 262], [96, 20]];
    svg.innerHTML =
      `<path class="c-line" d="${d}"/>` +
      pts.map((p, i) => `<circle class="c-star" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i % 3 === 0 ? 4.2 : 3}" style="--i:${i}"/>`).join('') +
      extra.map((p, i) => `<circle class="c-star" cx="${p[0]}" cy="${p[1]}" r="1.9" style="--i:${i * 1.5 + 2}"/>`).join('');
    const line = svg.querySelector('.c-line');
    line.style.setProperty('--len', Math.ceil(line.getTotalLength()));
  }

  function penTrail(el, delay, dur) {
    if (reduceMotion) return;
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      const start = performance.now();
      const ease = p => (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
      const stepFn = now => {
        const p = Math.min(1, (now - start) / dur);
        FX.dust(r.left + r.width * (.1 + .8 * ease(p)), r.top + r.height * (.5 + .14 * Math.sin(p * 22)), 2);
        if (p < 1) requestAnimationFrame(stepFn);
      };
      requestAnimationFrame(stepFn);
    }, delay);
  }

  async function typeOut(el, text) {
    const lede = $('#lede');
    el.textContent = '';
    if (reduceMotion) { el.textContent = text; lede.classList.add('is-typed'); return; }
    lede.classList.add('is-typing');
    for (const ch of text) {
      el.textContent += ch;
      await sleep(ch === ',' ? 260 : ch === '…' ? 380 : rand(34, 72));
    }
    lede.classList.remove('is-typing');
    lede.classList.add('is-typed');
  }

  let introRun = 0;
  async function intro() {
    const run = ++introRun;
    const w = $('#welcome');
    w.classList.remove('play');
    $('#btn-begin').classList.remove('is-ready');
    $('#hint').classList.remove('is-ready');
    $('#lede').classList.remove('is-typed', 'is-typing');
    $('#typed').textContent = '';
    void w.offsetWidth;
    try { await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), sleep(1200)]); } catch (e) { /* fonts optional */ }
    if (run !== introRun) return;
    w.classList.add('play');
    penTrail($('.hello span'), 1100, 1900);
    await sleep(reduceMotion ? 200 : 2500);
    if (run !== introRun) return;
    await typeOut($('#typed'), 'I made something special for you…');
    await sleep(250);
    if (run !== introRun) return;
    $('#btn-begin').classList.add('is-ready');
    $('#hint').classList.add('is-ready');
  }

  $('#btn-begin').addEventListener('click', e => {
    Sound.start();
    document.body.classList.add('started');
    const o = originOf(e, e.currentTarget);
    FX.hearts(o.x, o.y, 26, 1);
    setTimeout(() => Sound.sfx('chime'), 80);
    go(1, o);
  });

  $('#constellation-btn').addEventListener('click', e => {
    const o = originOf(e, e.currentTarget);
    FX.sparkles(o.x, o.y, 22, 1.2);
    Sound.sfx('chime');
    toast('Every star in this sky is a wish I made for you');
  });

  /* =============================================================
     2. Gift
     ============================================================= */

  const giftState = { opened: false };
  $('#gift-btn').addEventListener('click', async e => {
    const stage = $('#gift-stage');
    const btn = e.currentTarget;
    if (giftState.opened) {
      const o = centerOf($('#gift-card'));
      FX.sparkles(o.x, o.y, 14);
      Sound.sfx('tink');
      return;
    }
    giftState.opened = true;
    btn.setAttribute('aria-label', 'Gift opened');
    stage.classList.add('is-shaking');
    Sound.sfx('tink');
    setTimeout(() => Sound.sfx('tink'), 220);
    await sleep(reduceMotion ? 0 : 760);
    stage.classList.remove('is-shaking');
    stage.classList.add('is-open');
    Sound.sfx('chime');
    Clouds.gust(3);
    const r = btn.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * .45;
    FX.hearts(cx, cy, 38, 1.2);
    FX.confetti(cx, cy, 70);
    FX.sparkles(cx, cy, 22, 1.3);
    $('#gift-sub').textContent = 'Happy birthday, my love';
    setTimeout(() => unlock('gift'), 1200);
  });
  function resetGift() {
    giftState.opened = false;
    $('#gift-stage').classList.remove('is-open', 'is-shaking');
    $('#gift-btn').setAttribute('aria-label', 'Open the gift');
    $('#gift-sub').textContent = 'Tap the gift to open it';
    lock('gift');
  }

  /* =============================================================
     3. Letter, typed out
     ============================================================= */

  function flower(cx, cy, r, fill, center = '#E9C27F', rot = 0) {
    let s = `<g transform="translate(${cx} ${cy}) rotate(${rot})">`;
    for (let k = 0; k < 5; k++) {
      const a = k * 72 * Math.PI / 180;
      const ex = (Math.cos(a) * r * .55).toFixed(2), ey = (Math.sin(a) * r * .55).toFixed(2);
      s += `<ellipse cx="${ex}" cy="${ey}" rx="${(r * .52).toFixed(2)}" ry="${(r * .4).toFixed(2)}" transform="rotate(${k * 72} ${ex} ${ey})" fill="${fill}"/>`;
    }
    return s + `<circle r="${(r * .22).toFixed(2)}" fill="${center}"/></g>`;
  }
  function sprigSVG() {
    return `<svg class="sprig" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M18 108C40 84 60 60 96 22" fill="none" stroke="#9BB59E" stroke-width="2" stroke-linecap="round"/>
      <path d="M50 70C42 60 40 50 44 40" fill="none" stroke="#9BB59E" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M70 48C78 44 86 46 92 52" fill="none" stroke="#9BB59E" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="33" cy="88" rx="9" ry="3.8" transform="rotate(-50 33 88)" fill="#B5CDB5"/>
      <ellipse cx="62" cy="63" rx="8" ry="3.4" transform="rotate(22 62 63)" fill="#A9C4AA"/>
      <ellipse cx="80" cy="36" rx="3" ry="4.6" transform="rotate(40 80 36)" fill="#E89AB4"/>
      ${flower(96, 22, 11, '#EFA7BF', '#E7C27D', 10)}${flower(44, 38, 9, '#F6C4D3', '#E7C27D', 30)}${flower(92, 52, 7, '#E89AB4', '#E7C27D', 50)}
    </svg>`;
  }
  function sealSVG() {
    const N = 20, pts = [];
    for (let k = 0; k < N; k++) {
      const a = (k / N) * TAU;
      const r = 29.2 + (k % 2 ? 1.5 : -.6) + Math.sin(k * 2.3) * .8;
      pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]);
    }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let d = `M${mid(pts[N - 1], pts[0]).map(v => v.toFixed(2)).join(' ')}`;
    for (let k = 0; k < N; k++) {
      const m = mid(pts[k], pts[(k + 1) % N]);
      d += ` Q${pts[k][0].toFixed(2)} ${pts[k][1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
    }
    d += 'Z';
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="sealG" cx=".38" cy=".32" r=".78"><stop offset="0" stop-color="#E47A9D"/><stop offset=".6" stop-color="#B8496F"/><stop offset="1" stop-color="#8B2C50"/></radialGradient></defs>
      <path d="${d}" fill="url(#sealG)"/>
      <circle cx="32" cy="32" r="20.5" fill="none" stroke="#7E2547" stroke-opacity=".5" stroke-width="2.2"/>
      <circle cx="31.4" cy="31.4" r="20.5" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1"/>
      <path d="${HEART_D}" transform="translate(32.8 33.4) scale(1.1) translate(-12 -12.3)" fill="#fff" opacity=".22"/>
      <path d="${HEART_D}" transform="translate(32 32.6) scale(1.1) translate(-12 -12.3)" fill="#97305A"/>
      <ellipse cx="22" cy="18" rx="6.5" ry="3" transform="rotate(-35 22 18)" fill="#fff" opacity=".3"/>
    </svg>`;
  }
  const splitChars = text => Array.from(text).map(ch => (ch === ' ' ? ' ' : `<span class="ch">${esc(ch)}</span>`)).join('');

  function buildLetter() {
    const L = CONFIG.letter;
    $('#env-peek-text').textContent = L.greeting;
    $('#seal').innerHTML = sealSVG();
    const parts = [['greet', L.greeting]]
      .concat(L.paragraphs.map(p => ['body', p]))
      .concat(L.lastLine ? [['body last', L.lastLine]] : [])
      .concat([['closing', L.closing], ['sign', L.signature]]);
    $('#paper').innerHTML = sprigSVG() + parts.map(([cls, text]) => `<p class="${cls}" data-type>${splitChars(text)}</p>`).join('');
  }

  const typing = { run: 0, done: true, follow: true, followT: 0, lastFollow: 0 };
  function followCaret(ch) {
    if (!typing.follow) return;
    const now = performance.now();
    if (now - typing.lastFollow < 320) return;
    const r = ch.getBoundingClientRect();
    const limit = window.innerHeight - 150;
    if (r.bottom > limit) {
      typing.lastFollow = now;
      $('#letter').scrollBy({ top: r.bottom - limit + 90, behavior: 'smooth' });
    }
  }
  function charDelay(c, body) {
    if (!body) return rand(55, 95);
    if (c === ',') return 170;
    if (c === ':' || c === ';') return 210;
    if (c === '.' || c === '!' || c === '?') return 300;
    return rand(16, 34);
  }
  async function typeLetter() {
    const run = ++typing.run;
    typing.done = false;
    const paper = $('#paper');
    const skip = $('#type-skip');
    skip.hidden = false;
    skip.classList.remove('is-out');
    let caret = null;
    for (const block of $$('[data-type]', paper)) {
      const body = block.classList.contains('body');
      for (const ch of $$('.ch', block)) {
        if (run !== typing.run || typing.done) return;
        ch.classList.add('on');
        if (caret) caret.classList.remove('caret');
        ch.classList.add('caret');
        caret = ch;
        if (body) Sound.sfx('key');
        followCaret(ch);
        await sleep(charDelay(ch.textContent, body));
      }
      if (run !== typing.run || typing.done) return;
      if (body) Sound.sfx('ding');
      await sleep(body ? 420 : 260);
    }
    finishTyping();
  }
  function finishTyping() {
    if (typing.done) return;
    typing.done = true;
    const paper = $('#paper');
    paper.classList.add('is-complete');
    $$('.caret', paper).forEach(c => c.classList.remove('caret'));
    const skip = $('#type-skip');
    skip.classList.add('is-out');
    setTimeout(() => { skip.hidden = true; }, 600);
    const sign = $('.sign', paper);
    if (sign) { const o = centerOf(sign); FX.sparkles(o.x, o.y, 14, .9); }
    Sound.sfx('chime');
    unlock('letter');
  }
  $('#paper').addEventListener('click', () => { if (!typing.done) finishTyping(); });
  $('#type-skip').addEventListener('click', () => finishTyping());
  ['wheel', 'touchmove'].forEach(ev => $('#letter').addEventListener(ev, () => {
    if (typing.done) return;
    typing.follow = false;
    clearTimeout(typing.followT);
    typing.followT = setTimeout(() => { typing.follow = true; }, 3500);
  }, { passive: true }));

  const letterState = { open: false };
  $('#seal').addEventListener('click', async e => {
    if (letterState.open) return;
    letterState.open = true;
    const o = originOf(e, e.currentTarget);
    $('#envelope').classList.add('is-open');
    $('#letter-sub').classList.add('is-faded');
    Sound.sfx('pop');
    FX.sparkles(o.x, o.y, 18, 1.1);
    FX.hearts(o.x, o.y, 10, .7);
    setTimeout(() => Sound.sfx('paper'), 900);
    await sleep(reduceMotion ? 100 : 2050);
    $('#envelope-stage').classList.add('is-gone');
    await sleep(reduceMotion ? 50 : 650);
    $('#envelope-stage').hidden = true;
    $('#letter-sub').textContent = 'Written with all my heart';
    $('#letter-sub').classList.remove('is-faded');
    $('#paper').hidden = false;
    await sleep(reduceMotion ? 0 : 900);
    typeLetter();
  });
  function resetLetter() {
    typing.run++;
    typing.done = true;
    letterState.open = false;
    $('#envelope').classList.remove('is-open');
    const st = $('#envelope-stage');
    st.hidden = false;
    st.classList.remove('is-gone');
    const paper = $('#paper');
    paper.hidden = true;
    paper.classList.remove('is-complete');
    $$('.ch', paper).forEach(c => c.classList.remove('on', 'caret'));
    $('#type-skip').hidden = true;
    $('#letter-sub').textContent = 'Tap the seal to open my letter';
    $('#letter-sub').classList.remove('is-faded');
    lock('letter');
  }

  /* =============================================================
     4. Reasons: a deck to flip and fling
     ============================================================= */

  const deck = { top: 0, flipped: false, revealed: new Set(), done: false };
  const deckEl = $('#deck');
  const DEPTH = [[0, 0, 0, 1], [0, 13, -3.2, .95], [0, 24, 2.8, .9], [0, 30, 0, .86], [0, 30, 0, .86]];

  function buildDeck() {
    const total = CONFIG.reasons.length;
    $('#reasons-title').textContent = `${total} reasons why you're special`;
    deckEl.innerHTML = '';
    CONFIG.reasons.forEach((text, i) => {
      const c = document.createElement('div');
      c.className = 'rcard';
      c.dataset.i = i;
      c.setAttribute('role', 'button');
      c.setAttribute('aria-label', `Reveal reason ${i + 1}`);
      c.innerHTML =
        `<div class="rcard-inner">` +
        `<div class="rcard-face rcard-front"><span class="rc-label">Reason</span><span class="rc-num">${i + 1}</span><svg class="rc-heart" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg><span class="rc-tap">Tap to reveal</span></div>` +
        `<div class="rcard-face rcard-back"><span class="rb-label">Reason ${i + 1} of ${total}</span><p class="rb-text">${esc(text)}</p><svg class="rb-heart" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg><span class="rb-next">${i < total - 1 ? 'Swipe or tap for the next one' : 'Tap to see them all'}</span></div>` +
        `</div>`;
      deckEl.append(c);
    });
    const chips = $('#chips');
    chips.innerHTML = '';
    CONFIG.reasons.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('aria-label', `Reason ${i + 1}, not revealed yet`);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg>';
      b.addEventListener('click', () => {
        if (deck.revealed.has(i)) openReason(i);
        else toast('Reveal this one from the deck first');
      });
      chips.append(b);
    });
    layoutDeck();
  }
  const cardsInDeck = () => $$('.rcard', deckEl);
  const topCard = () => cardsInDeck()[deck.top] || null;

  function layoutDeck() {
    cardsInDeck().forEach((c, i) => {
      const depth = i - deck.top;
      if (depth < 0) {
        c.removeAttribute('data-depth');
        c.tabIndex = -1;
        if (!c.classList.contains('is-thrown')) c.classList.add('is-gone');
        return;
      }
      const D = DEPTH[Math.min(depth, 4)];
      c.dataset.depth = String(Math.min(depth, 4));
      c.style.zIndex = String(100 - depth);
      c.style.setProperty('--dx', `${D[0]}px`);
      c.style.setProperty('--dy', `${D[1]}px`);
      c.style.setProperty('--rot', `${D[2]}deg`);
      c.style.setProperty('--sc', String(D[3]));
      c.tabIndex = depth === 0 ? 0 : -1;
    });
  }

  function markRevealed(i) {
    if (deck.revealed.has(i)) return;
    deck.revealed.add(i);
    const chip = $$('.chip')[i];
    if (chip) { chip.classList.add('is-on'); chip.setAttribute('aria-label', `Read reason ${i + 1} again`); }
  }

  function flipTop() {
    const c = topCard();
    if (!c || deck.flipped) return;
    deck.flipped = true;
    const i = Number(c.dataset.i);
    const inner = c.querySelector('.rcard-inner');
    inner.animate([
      { transform: 'rotateY(0deg) scale(1) translateZ(0)' },
      { transform: 'rotateY(100deg) scale(1.1) translateZ(60px)', offset: .38 },
      { transform: 'rotateY(196deg) scale(1.04) translateZ(20px)', offset: .7 },
      { transform: 'rotateY(175deg) scale(1)', offset: .86 },
      { transform: 'rotateY(180deg) scale(1)' },
    ], { duration: reduceMotion ? 1 : 1050, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' });
    Sound.sfx('flip');
    setTimeout(() => {
      const o = centerOf(c);
      FX.hearts(o.x, o.y, 24, 1);
      FX.sparkles(o.x, o.y, 18, 1.2);
      Sound.sfx('chime');
    }, reduceMotion ? 0 : 400);
    markRevealed(i);
    c.setAttribute('aria-label', `Reason ${i + 1}: ${CONFIG.reasons[i]} Activate for the next one.`);
    $('#deck-sub').textContent = i < CONFIG.reasons.length - 1 ? 'Swipe it away, or tap, for the next one' : 'Tap the card to see all ten together';
  }

  function throwTop(dir = 1, lift = 0) {
    const c = topCard();
    if (!c) return;
    c.classList.remove('is-dragging');
    c.classList.add('is-thrown');
    c.style.setProperty('--gx', `${dir * (window.innerWidth * .8 + 260)}px`);
    c.style.setProperty('--gy', `${-80 + lift}px`);
    c.style.setProperty('--gr', `${dir * 34}deg`);
    Sound.sfx('swish');
    deck.top++;
    deck.flipped = false;
    setTimeout(() => c.classList.add('is-gone'), 650);
    layoutDeck();
    const next = topCard();
    if (next) {
      $('#deck-sub').textContent = 'Tap the card to reveal a reason';
      setTimeout(() => { if (document.activeElement === c || document.activeElement === document.body) next.focus({ preventScroll: true }); }, 100);
    } else {
      setTimeout(showBoard, 450);
    }
  }

  function tapTop() {
    if (deck.done) return;
    if (!deck.flipped) flipTop();
    else throwTop(1);
  }

  (() => {
    let drag = null;
    deckEl.addEventListener('pointerdown', e => {
      const c = e.target.closest('.rcard');
      if (!c || c !== topCard()) return;
      drag = { c, x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, v: 0, moved: false, id: e.pointerId };
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    deckEl.addEventListener('pointermove', e => {
      const c = topCard();
      if (c && !drag && e.target.closest('.rcard') === c) {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
        c.style.setProperty('--my', `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 8 && deck.flipped) {
        drag.moved = true;
        drag.c.classList.add('is-dragging');
      }
      if (!drag.moved) return;
      const dt = Math.max(1, e.timeStamp - drag.lt);
      drag.v = .7 * ((e.clientX - drag.lx) / dt) + .3 * drag.v;
      drag.lx = e.clientX; drag.lt = e.timeStamp;
      drag.c.style.setProperty('--gx', `${dx}px`);
      drag.c.style.setProperty('--gy', `${dy * .35}px`);
      drag.c.style.setProperty('--gr', `${dx * .06}deg`);
    });
    const end = e => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.moved) { if (e.type === 'pointerup') tapTop(); return; }
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) > 90 || Math.abs(d.v) > .55) {
        throwTop(Math.sign(dx || d.v) || 1, dy * .35);
      } else {
        d.c.classList.remove('is-dragging');
        ['--gx', '--gy', '--gr'].forEach(p => d.c.style.removeProperty(p));
      }
    };
    deckEl.addEventListener('pointerup', end);
    deckEl.addEventListener('pointercancel', end);
    deckEl.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.rcard') === topCard()) { e.preventDefault(); tapTop(); }
    });
  })();

  function openReason(i) {
    $('#note-title').textContent = `Reason ${i + 1}`;
    $('#note-text').textContent = CONFIG.reasons[i];
    Sound.sfx('tink');
    Modal.open($('#note-modal'), $('#note-close'));
  }
  $('#note-close').addEventListener('click', () => Modal.close());

  function showBoard() {
    if (deck.done) return;
    deck.done = true;
    deckEl.hidden = true;
    const board = $('#heart-board');
    board.hidden = false;
    board.innerHTML = '';
    const W = board.clientWidth, H = board.clientHeight;
    const n = CONFIG.reasons.length;
    const k = Math.min(W / 36, H / 33) * .95;
    const cy = H / 2 - 2.65 * k;
    // Sample the heart curve and place the cards at equal distances along it.
    const hp = t => [16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];
    const samples = [], lens = [0];
    for (let s = 0; s <= 600; s++) samples.push(hp((s / 600) * TAU));
    for (let s = 1; s < samples.length; s++) lens.push(lens[s - 1] + Math.hypot(samples[s][0] - samples[s - 1][0], samples[s][1] - samples[s - 1][1]));
    const total = lens[lens.length - 1];
    const startAt = 0;
    for (let i = 0; i < n; i++) {
      const want = (startAt + (i / n) * total) % total;
      let s = 0;
      while (s < lens.length - 1 && lens[s] < want) s++;
      const [hx, hy] = samples[s];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mini';
      b.textContent = String(i + 1);
      b.setAttribute('aria-label', `Read reason ${i + 1}`);
      b.style.setProperty('--x', `${(W / 2 + hx * k).toFixed(1)}px`);
      b.style.setProperty('--y', `${(cy - hy * k).toFixed(1)}px`);
      b.style.setProperty('--r', `${(hx / 16 * 14).toFixed(1)}deg`);
      b.style.setProperty('--i', String(i));
      b.addEventListener('click', () => openReason(i));
      board.append(b);
    }
    const center = document.createElement('div');
    center.className = 'board-heart';
    center.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg><span>${n} of ${n}</span>`;
    center.style.top = `${(cy + 3.4 * k).toFixed(1)}px`;
    board.append(center);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $$('.mini', board).forEach(m => m.classList.add('is-in'));
      board.classList.add('is-on');
    }));
    $('#reasons').classList.add('is-complete');
    $('#deck-sub').textContent = 'Tap any card to read it again';
    $('#reveal-all').hidden = true;
    $('#reasons [data-go="next"]').classList.add('is-calling');
    setTimeout(() => {
      const o = centerOf(board);
      FX.hearts(o.x, o.y, 40, 1.3);
      FX.confetti(o.x, o.y, 50);
      Sound.sfx('chime');
    }, 500);
  }

  $('#reveal-all').addEventListener('click', () => {
    CONFIG.reasons.forEach((_, i) => {
      if (!deck.revealed.has(i)) setTimeout(() => { markRevealed(i); Sound.sfx('tink'); }, i * 70);
    });
    setTimeout(() => {
      cardsInDeck().forEach(c => c.classList.add('is-gone'));
      deck.top = CONFIG.reasons.length;
      showBoard();
    }, CONFIG.reasons.length * 70 + 150);
  });

  function resetDeck() {
    deck.top = 0;
    deck.flipped = false;
    deck.revealed.clear();
    deck.done = false;
    deckEl.hidden = false;
    const board = $('#heart-board');
    board.hidden = true;
    board.classList.remove('is-on');
    board.innerHTML = '';
    $('#reasons').classList.remove('is-complete');
    $('#reveal-all').hidden = false;
    $('#reasons [data-go="next"]').classList.remove('is-calling');
    $('#deck-sub').textContent = 'Tap the card to reveal a reason';
    buildDeck();
  }

  /* =============================================================
     5. Photos pegged to a string. Each one develops as it reaches the middle.
     Adapted from the Polaroid Line Carousel.
     ============================================================= */

  function illus(i, u) {
    const id = n => `${n}${u}`;
    const open = '<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
    switch (i % 6) {
      case 0: {
        const stars = [[28, 30, 1.5], [56, 16, 1], [86, 42, 1.7], [18, 72, 1.1], [110, 20, 1.2], [182, 100, 1.2], [66, 66, .9], [186, 22, 1.4], [122, 96, .8]]
          .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`).join('');
        return `${open}<defs>
          <linearGradient id="${id('s')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A97FBC"/><stop offset=".55" stop-color="#E3A9C8"/><stop offset="1" stop-color="#F8D5E1"/></linearGradient>
          <radialGradient id="${id('g')}"><stop offset="0" stop-color="#FFF4E4" stop-opacity=".85"/><stop offset="1" stop-color="#FFF4E4" stop-opacity="0"/></radialGradient>
          <mask id="${id('m')}"><rect width="200" height="200" fill="#fff"/><circle cx="151" cy="49" r="21" fill="#000"/></mask></defs>
          <rect width="200" height="200" fill="url(#${id('s')})"/>
          <circle cx="140" cy="58" r="52" fill="url(#${id('g')})"/>
          <circle cx="140" cy="58" r="23" fill="#FFF5E6" mask="url(#${id('m')})"/>
          ${stars}
          <path d="${SPARK_D}" transform="translate(36 40) scale(.55)" fill="#fff"/>
          <path d="M0 146C38 118 82 124 114 138 146 152 172 132 200 124V200H0Z" fill="#DC9DBB"/>
          <rect x="52" y="115" width="3" height="18" rx="1" fill="#93527A"/>
          <path d="${HEART_D}" transform="translate(42.3 96) scale(.95)" fill="#B9668E"/>
          <path d="M0 168C36 150 74 148 104 160 138 174 170 162 200 154V200H0Z" fill="#C67AA0"/>
          ${[[30, 176], [88, 168], [150, 172], [174, 182], [60, 188]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#FFE3A6"/>`).join('')}
        </svg>`;
      }
      case 1:
        return `${open}<defs>
          <linearGradient id="${id('b')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCE9EF"/><stop offset="1" stop-color="#F5CFDC"/></linearGradient>
          <radialGradient id="${id('w')}" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#FFE7C2"/><stop offset="1" stop-color="#FFF8F3"/></radialGradient></defs>
          <rect width="200" height="200" fill="url(#${id('b')})"/>
          <path d="M44 132V70A56 56 0 0 1 156 70V132Z" fill="url(#${id('w')})" stroke="#EDC3D2" stroke-width="5"/>
          <path d="M100 15V132M44 88H156" stroke="#EDC3D2" stroke-width="3"/>
          <circle cx="128" cy="104" r="14" fill="#FFD9A6" opacity=".7"/>
          <rect y="146" width="200" height="54" fill="#E8B2C5"/>
          <rect y="143" width="200" height="6" fill="#F3C9D6"/>
          <ellipse cx="73" cy="146" rx="28" ry="4.5" fill="#FFF1F5"/>
          <ellipse cx="131" cy="146" rx="28" ry="4.5" fill="#FFF1F5"/>
          <path d="M92 116a9 9 0 0 1 0 18" fill="none" stroke="#FFF7F9" stroke-width="5"/>
          <path d="M54 110h38v24a10 10 0 0 1-10 10H64a10 10 0 0 1-10-10z" fill="#FFF7F9"/>
          <rect x="54" y="122" width="38" height="5" fill="#F3B6C9"/>
          <ellipse cx="73" cy="110" rx="19" ry="3.6" fill="#B6806A"/>
          <path d="M150 116a9 9 0 0 1 0 18" fill="none" stroke="#D9668E" stroke-width="5"/>
          <path d="M112 110h38v24a10 10 0 0 1-10 10h-18a10 10 0 0 1-10-10z" fill="#D9668E"/>
          <path d="${HEART_D}" transform="translate(124.5 118) scale(.55)" fill="#FFF7F9"/>
          <ellipse cx="131" cy="110" rx="19" ry="3.6" fill="#A8705C"/>
          <path d="M73 102C66 92 80 86 74 76 70 68 78 62 88 64" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
          <path d="M131 102C138 92 124 86 130 76 134 68 126 62 116 64" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
          <path d="${HEART_D}" transform="translate(91 40) scale(.75)" fill="none" stroke="#fff" stroke-width="3.2" opacity=".95"/>
        </svg>`;
      case 2:
        return `${open}<defs>
          <linearGradient id="${id('s')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9A6C4"/><stop offset=".5" stop-color="#F8BFB9"/><stop offset="1" stop-color="#FFE0BE"/></linearGradient>
          <linearGradient id="${id('w')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E79DB6"/><stop offset="1" stop-color="#B57AA4"/></linearGradient>
          <radialGradient id="${id('g')}"><stop offset="0" stop-color="#FFF3D9"/><stop offset="1" stop-color="#FFF3D9" stop-opacity="0"/></radialGradient></defs>
          <rect width="200" height="200" fill="url(#${id('s')})"/>
          <circle cx="100" cy="124" r="66" fill="url(#${id('g')})" opacity=".85"/>
          <circle cx="100" cy="124" r="30" fill="#FFF1D4"/>
          <ellipse cx="46" cy="58" rx="30" ry="7" fill="#FFE9EF" opacity=".6"/>
          <ellipse cx="150" cy="44" rx="24" ry="6" fill="#FFE9EF" opacity=".55"/>
          <ellipse cx="162" cy="84" rx="18" ry="4" fill="#FFE9EF" opacity=".5"/>
          <rect y="124" width="200" height="76" fill="url(#${id('w')})"/>
          ${[[132, 46], [141, 34], [150, 40], [160, 24], [171, 30], [184, 16]].map(([y, w]) => `<rect x="${100 - w / 2}" y="${y}" width="${w}" height="2.6" rx="1.3" fill="#FFE6C6" opacity=".78"/>`).join('')}
          <path d="M58 76q6-6 12 0 6-6 12 0" fill="none" stroke="#8E4F72" stroke-width="2" stroke-linecap="round"/>
          <path d="M88 62q4-4 8 0 4-4 8 0" fill="none" stroke="#8E4F72" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
      case 3: {
        const cloud = (cx, cy, s) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="#fff"><circle cx="-16" cy="4" r="12"/><circle cx="0" cy="-4" r="16"/><circle cx="18" cy="4" r="11"/><rect x="-28" y="4" width="56" height="12" rx="6"/></g>`;
        return `${open}<defs>
          <linearGradient id="${id('s')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBD3EE"/><stop offset="1" stop-color="#FDEEF3"/></linearGradient>
          <radialGradient id="${id('h')}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#F7A2BE"/><stop offset="1" stop-color="#C2456F"/></radialGradient></defs>
          <rect width="200" height="200" fill="url(#${id('s')})"/>
          <g opacity=".92">${cloud(42, 150, 1)}${cloud(162, 64, .8)}${cloud(152, 172, .7)}${cloud(36, 50, .55)}</g>
          <path d="M104.5 120C98 138 112 152 100 172 94 182 98 192 95 204" fill="none" stroke="#9A5579" stroke-width="1.3"/>
          <path d="${HEART_D}" transform="translate(54 28) scale(4.2)" fill="url(#${id('h')})"/>
          <ellipse cx="80" cy="58" rx="7" ry="12" transform="rotate(-32 80 58)" fill="#fff" opacity=".42"/>
          <path d="M100.5 114h8l-4 6z" fill="#B23F68"/>
        </svg>`;
      }
      case 4: {
        const fl = [[104, 96, 10, '#F7B2C8'], [134, 58, 8.5, '#FFFFFF'], [84, 95, 7.5, '#F3A0BC'], [152, 70, 9.5, '#F9C6D6'], [60, 124, 8.5, '#FFFFFF'], [178, 61, 7.5, '#F3A0BC'], [34, 140, 7.5, '#F9C6D6'], [120, 83, 6.5, '#FFFFFF']]
          .map(([x, y, r, cl], k) => flower(x, y, r * 1.45, cl, '#E9B872', k * 17)).join('');
        const petals = [[40, 60, -30], [72, 38, 20], [160, 128, 40], [118, 160, -10], [28, 98, 60], [182, 170, 15], [90, 178, -40]]
          .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="5.4" ry="3.3" transform="rotate(${r} ${x} ${y})" fill="#F3AFC6" opacity=".85"/>`).join('');
        return `${open}<defs><linearGradient id="${id('b')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4F7"/><stop offset="1" stop-color="#F6D2DF"/></linearGradient></defs>
          <rect width="200" height="200" fill="url(#${id('b')})"/>
          <circle cx="150" cy="150" r="70" fill="#fff" opacity=".35"/>
          <path d="M-6 152C38 134 70 120 104 96 130 78 158 68 206 56" fill="none" stroke="#86506E" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M104 96C112 78 120 66 134 58" fill="none" stroke="#86506E" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M62 124C66 110 74 102 86 95" fill="none" stroke="#86506E" stroke-width="3" stroke-linecap="round"/>
          <path d="M150 70C156 62 166 58 178 61" fill="none" stroke="#86506E" stroke-width="2.6" stroke-linecap="round"/>
          ${fl}${petals}
        </svg>`;
      }
      default: {
        const stars = [[20, 24], [48, 12], [90, 30], [130, 14], [176, 30], [36, 58], [110, 52], [188, 64], [70, 44]]
          .map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k % 3 ? .9 : 1.4}" fill="#fff" opacity=".9"/>`).join('');
        let hd = '';
        for (let k = 0; k < 12; k++) {
          const t = (k / 12) * TAU;
          hd += `<circle cx="${(150 + 16 * Math.pow(Math.sin(t), 3) * 1.1).toFixed(1)}" cy="${(44 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.1).toFixed(1)}" r="1.1" fill="#FFE9B8"/>`;
        }
        const back = [[0, 120, 26], [22, 104, 22], [40, 128, 18], [56, 96, 26], [80, 116, 20], [98, 88, 24], [120, 110, 22], [140, 98, 26], [164, 118, 18], [180, 106, 24]]
          .map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${200 - y}" fill="#946290"/>`).join('');
        let front = '', wins = '';
        for (const [x, y, w] of [[0, 138, 30], [28, 124, 24], [50, 146, 22], [70, 116, 30], [98, 134, 22], [118, 108, 28], [144, 130, 24], [166, 120, 34]]) {
          front += `<rect x="${x}" y="${y}" width="${w}" height="${200 - y}" fill="#5F3A67"/>`;
          const cols = Math.floor((w - 6) / 7), rows = Math.floor((200 - y - 12) / 9);
          for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) {
            if ((r * 3 + cc * 5 + x) % 4 !== 0) wins += `<rect x="${x + 4 + cc * 7}" y="${y + 7 + r * 9}" width="3" height="4" fill="#FFD99A" opacity=".85"/>`;
          }
        }
        return `${open}<defs>
          <linearGradient id="${id('s')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6D477B"/><stop offset=".55" stop-color="#B37CA4"/><stop offset="1" stop-color="#F2B7C9"/></linearGradient>
          <radialGradient id="${id('g')}" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#FFC9DA" stop-opacity=".7"/><stop offset="1" stop-color="#FFC9DA" stop-opacity="0"/></radialGradient></defs>
          <rect width="200" height="200" fill="url(#${id('s')})"/>
          <rect width="200" height="200" fill="url(#${id('g')})"/>
          ${stars}${hd}${back}${front}${wins}
        </svg>`;
      }
    }
  }

  let illusSeq = 0;
  function photoMarkup(p, i) {
    if (p.src && !p.failed) return `<img src="${esc(p.src)}" alt="${esc(p.caption || 'A photo of us')}" decoding="async" draggable="false">`;
    return illus(i, `p${i}x${illusSeq++}`);
  }

  const PL = (() => {
    const root = $('#pl'), wrap = $('#pl-cards');
    const path = $('#pl-path'), twine = $('#pl-twine'), charms = $('#pl-charms');
    const photos = CONFIG.photos, n = photos.length;
    const S = { off: 0, vel: 0, target: 0, a: [], w: [] };
    const developed = new Set();
    let W = 0, H = 0, cw = 240, spacing = 264, y0 = 30, sag = 40;
    let active = -1, drag = null, lastTouch = 0, running = false, auto = 0, devTimer = 0;
    const cards = [];

    const springStep = (x, v, target, dt, k = 70) => { const c = 2 * Math.sqrt(k); const nv = v + (k * (target - x) - c * v) * dt; return [x + nv * dt, nv]; };
    const swingStep = (a, w, lineVel, dt, gain) => { const nw = w + (-38 * a - 4.2 * w + lineVel * .0034 * gain) * dt; return [clamp(a + nw * dt, -.6, .6), nw]; };
    const nearestAt = off => clamp(Math.round(off / spacing), 0, Math.max(0, n - 1));
    const stringY = x => { const t = clamp(x / W, 0, 1); return y0 + 4 * sag * t * (1 - t); };

    function build() {
      wrap.innerHTML = '';
      cards.length = 0;
      photos.forEach((p, i) => {
        const el = document.createElement('div');
        el.className = 'pl-card';
        el.dataset.i = i;
        el.dataset.on = '0';
        el.innerHTML =
          `<div class="pl-print"><div class="pl-shot"><div class="pl-media">${photoMarkup(p, i)}</div><div class="pl-dev"></div></div>` +
          `<div class="pl-note">${esc(p.caption || '')}</div></div>` +
          `<div class="pl-peg"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg></div>`;
        const img = el.querySelector('img');
        if (img) img.addEventListener('error', () => { p.failed = true; el.querySelector('.pl-media').innerHTML = illus(i, `pf${i}x${illusSeq++}`); }, { once: true });
        wrap.append(el);
        cards.push(el);
      });
    }

    function drawString() {
      const d = `M0 ${y0.toFixed(1)} Q${(W / 2).toFixed(1)} ${(y0 + 2 * sag).toFixed(1)} ${W.toFixed(1)} ${y0.toFixed(1)}`;
      path.setAttribute('d', d);
      twine.setAttribute('d', d);
      let s = '';
      const step = W < 600 ? 74 : 92;
      let k = 0;
      for (let x = step / 2; x < W; x += step, k++) {
        const y = stringY(x);
        if (k % 2 === 0) {
          s += `<g class="charm" style="transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px;--sw:${(3.2 + (k % 3) * .7).toFixed(1)}s">` +
            `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 11).toFixed(1)}" stroke="#A9707F" stroke-width=".9"/>` +
            `<path d="${HEART_D}" transform="translate(${(x - 5.2).toFixed(1)} ${(y + 9).toFixed(1)}) scale(.44)" fill="url(#charmGrad)"/></g>`;
        } else {
          s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 6).toFixed(1)}" stroke="#A9707F" stroke-width=".9"/>` +
            `<circle class="charm-bulb" style="--bd:${(-k * .4).toFixed(1)}s" cx="${x.toFixed(1)}" cy="${(y + 9.5).toFixed(1)}" r="3.6" fill="${k % 4 === 1 ? '#FFE3A3' : '#FFC6D8'}"/>`;
        }
      }
      charms.innerHTML = s;
    }

    function measure() {
      if (!root.clientWidth || !root.clientHeight) return;
      W = root.clientWidth; H = root.clientHeight;
      sag = W < 600 ? 30 : 48;
      cw = Math.round(clamp(Math.min(320, W * .68, (H - 96) * .8), 140, 320));
      spacing = cw * 1.1;
      y0 = Math.max(22, (H - (cw + 72)) / 2 - sag * .7);
      root.style.setProperty('--cw', `${cw}px`);
      const a = Math.max(0, active);
      S.off = S.target = a * spacing;
      S.vel = 0;
      drawString();
    }

    function caption(i) {
      const p = photos[i];
      $('#pl-cap').innerHTML = `<span class="pl-title">${esc(p.caption || '')}</span>${p.note ? `<span class="pl-sub">${esc(p.note)}</span>` : ''}`;
      $('#pl-count').innerHTML = `<b>${i + 1}</b> of ${n}`;
      $('#pl-live').textContent = `Photo ${i + 1} of ${n}${p.caption ? ': ' + p.caption : ''}`;
    }

    function develop(i) {
      if (developed.has(i)) return;
      developed.add(i);
      const el = cards[i];
      el.classList.add('is-developed');
      Sound.sfx('develop');
      setTimeout(() => {
        if (!running) return;
        const o = centerOf(el.querySelector('.pl-shot'));
        FX.sparkles(o.x, o.y, 10, .8);
      }, 1700);
    }

    function setActive(i) {
      if (i === active) return;
      active = i;
      cards.forEach((c, k) => { c.dataset.on = k === i ? '1' : '0'; });
      caption(i);
      clearTimeout(devTimer);
      if (!developed.has(i)) devTimer = setTimeout(() => { if (active === i && running) develop(i); }, 450);
    }

    function goTo(i) { S.target = clamp(i, 0, n - 1) * spacing; }
    function step(dir) { lastTouch = performance.now(); goTo(clamp(Math.max(0, active) + dir, 0, n - 1)); }

    function frame(dt, now) {
      if (!running || !W) return;
      let lineVel;
      if (drag && drag.moved) {
        lineVel = drag.v * 1000;
      } else {
        const before = S.off;
        [S.off, S.vel] = springStep(S.off, S.vel, S.target, dt);
        lineVel = -(S.off - before) / Math.max(dt, 1e-3);
      }
      const g = reduceMotion ? 0 : 1;
      const near = nearestAt(S.off);
      for (let i = 0; i < n; i++) {
        const el = cards[i];
        const x = W / 2 + i * spacing - S.off;
        if (x < -cw * 1.5 || x > W + cw * 1.5) { el.style.visibility = 'hidden'; continue; }
        el.style.visibility = '';
        let a = S.a[i] || 0, av = S.w[i] || 0;
        [a, av] = swingStep(a, av, lineVel, dt, g);
        if (g) a += Math.sin(now / 1300 + i * 1.7) * .0009;
        S.a[i] = a; S.w[i] = av;
        const y = stringY(x) - 8;
        el.style.transform = `translate(${(x - cw / 2).toFixed(1)}px,${y.toFixed(1)}px) rotate(${a.toFixed(4)}rad)`;
        el.style.zIndex = String(i === near ? n + 1 : n - Math.abs(i - near));
      }
      if (near !== active) setActive(near);
    }

    root.addEventListener('pointerdown', e => {
      lastTouch = performance.now();
      drag = { x: e.clientX, off: S.off, lx: e.clientX, lt: e.timeStamp, v: 0, moved: false };
    });
    root.addEventListener('pointermove', e => {
      const d = drag;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 6) {
        d.moved = true;
        root.classList.add('is-drag');
        try { root.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      if (!d.moved) return;
      const dt = Math.max(1, e.timeStamp - d.lt);
      d.v = .7 * ((e.clientX - d.lx) / dt) + .3 * d.v;
      d.lx = e.clientX; d.lt = e.timeStamp;
      const max = (n - 1) * spacing;
      let off = d.off - dx;
      if (off < 0) off *= .35;
      if (off > max) off = max + (off - max) * .35;
      S.off = off;
    });
    const up = e => {
      const d = drag;
      drag = null;
      lastTouch = performance.now();
      if (!d) return;
      if (d.moved) {
        root.classList.remove('is-drag');
        S.vel = -d.v * 1000;
        goTo(nearestAt(S.off - d.v * 180));
        return;
      }
      if (e.type !== 'pointerup') return;
      const card = e.target.closest('.pl-card');
      if (!card) return;
      const i = Number(card.dataset.i);
      if (i === active) { develop(i); openPhoto(i); }
      else goTo(i);
    };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Enter' || e.key === ' ') { develop(active); openPhoto(active); }
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    $('#pl-prev').addEventListener('click', () => step(-1));
    $('#pl-next').addEventListener('click', () => step(1));
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (running) measure(); }).observe(root);

    function start() {
      running = true;
      measure();
      if (active < 0) setActive(0);
      else if (!developed.has(active)) devTimer = setTimeout(() => develop(active), 600);
      clearInterval(auto);
      auto = setInterval(() => {
        if (!running || document.hidden || drag || Modal.current) return;
        if (performance.now() - lastTouch < 5200) return;
        goTo(active >= n - 1 ? 0 : active + 1);
      }, 5200);
    }
    function stop() {
      clearInterval(auto);
      setTimeout(() => { if (ids[current] !== 'gallery') running = false; }, 600);
    }
    function reset() {
      developed.clear();
      cards.forEach(c => c.classList.remove('is-developed'));
      active = -1;
      S.off = S.target = S.vel = 0;
    }
    build();
    return { start, stop, reset, frame };
  })();
  enter.gallery = () => PL.start();
  leave.gallery = () => PL.stop();

  /* ---------- Photo viewer ---------- */

  let photoIdx = 0;
  function renderPhoto() {
    const p = CONFIG.photos[photoIdx];
    const ph = $('#lb-photo');
    ph.innerHTML = '';
    if (p.src && !p.failed) {
      const img = new Image();
      img.alt = p.caption || 'A photo of us';
      img.addEventListener('error', () => { p.failed = true; renderPhoto(); }, { once: true });
      img.src = p.src;
      ph.append(img);
    } else {
      ph.innerHTML = illus(photoIdx, `lb${illusSeq++}`);
    }
    $('#lb-caption').textContent = p.caption || '';
    $('#lb-count').textContent = `${photoIdx + 1} of ${CONFIG.photos.length}`;
  }
  function openPhoto(i) {
    photoIdx = i;
    renderPhoto();
    Sound.sfx('flip');
    Modal.open($('#lightbox'), $('#lb-close'));
  }
  function stepPhoto(d) {
    photoIdx = (photoIdx + d + CONFIG.photos.length) % CONFIG.photos.length;
    const f = $('#lb-frame');
    f.classList.remove('swap-l', 'swap-r');
    void f.offsetWidth;
    f.classList.add(d > 0 ? 'swap-l' : 'swap-r');
    renderPhoto();
    Sound.sfx('flip');
  }
  $('#lb-close').addEventListener('click', () => Modal.close());
  $('#lb-prev').addEventListener('click', () => stepPhoto(-1));
  $('#lb-next').addEventListener('click', () => stepPhoto(1));
  (() => {
    let sx = null, sy = null;
    const lb = $('#lightbox');
    lb.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    lb.addEventListener('pointerup', e => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && !e.target.closest('button')) stepPhoto(dx < 0 ? 1 : -1);
      sx = sy = null;
    });
  })();

  /* =============================================================
     6. Roses, hearts and wishes
     ============================================================= */

  const garden = { roses: [], roseCount: 0, heartCount: 0, wishIdx: 0, autoPlanted: false, frontY: () => 0, h: 0, hintSeen: false, holdTip: false };
  const ROSE_SETS = [
    { dk: '#A8325A', md: '#D2557E', lt: '#EE8AA9', dp: '#86244A' },
    { dk: '#DB7D9C', md: '#F2AFC4', lt: '#FFE0EA', dp: '#C4628A' },
    { dk: '#E8BFCD', md: '#FFF1F5', lt: '#FFFFFF', dp: '#DDA2B8' },
    { dk: '#D9707A', md: '#F4A196', lt: '#FFD2C6', dp: '#BD5560' },
  ];
  const ROSE_SVG = `<svg viewBox="0 0 60 110" aria-hidden="true">
    <path class="r-stem" d="M30 44C27 62 34 80 30 108"/>
    <path class="r-leaf r-leaf-l" d="M30 72C19 63 10 67 7 73 15 78 24 77 30 72Z"/>
    <path class="r-leaf r-leaf-r" d="M31 86C42 77 50 80 53 86 46 92 38 92 31 86Z"/>
    <g class="r-bloom">
      <path class="r-dk" d="M30 12C15 9 6 22 11 35 15 46 26 48 30 46Z"/>
      <path class="r-dk" d="M30 12C45 9 54 22 49 35 45 46 34 48 30 46Z"/>
      <path class="r-dp" d="M30 13C21 15 20 29 30 31 40 29 39 15 30 13Z"/>
      <path class="r-sw" d="M24 23C25 18 34 17 36 23 37 27 31 29 28 26"/>
      <path class="r-md" d="M11 29C11 44 21 52 30 52 39 52 49 44 49 29 43 37 37 40 30 40 23 40 17 37 11 29Z"/>
      <path class="r-lt" d="M13 31C15 43 23 50 32 51 26 45 21 39 13 31Z"/>
      <path class="r-sh" d="M47 31C45 41 39 47 33 50 39 43 43 37 47 31Z"/>
    </g></svg>`;

  function drawHills() {
    const g = $('#ground'), svg = $('#hills');
    const w = g.clientWidth, h = g.clientHeight;
    if (!w || !h) return;
    garden.h = h;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const curve = (y0, amp, ph, k) => xx => y0 + Math.sin(ph + xx / k) * amp + Math.sin(ph * 2 + xx / (k * .37)) * amp * .25;
    const backY = curve(h * .14, h * .05, 1.3, w / 5);
    const frontY = curve(h * .3, h * .04, 4.1, w / 4.2);
    garden.frontY = frontY;
    const path = fn => {
      const steps = Math.ceil(w / 18);
      let d = `M0 ${h} L0 ${fn(0).toFixed(1)}`;
      for (let i = 1; i <= steps; i++) { const xx = (i * w) / steps; d += ` L${xx.toFixed(1)} ${fn(xx).toFixed(1)}`; }
      return d + ` L${w} ${h}Z`;
    };
    let tufts = '';
    for (let xx = 14; xx < w; xx += rand(26, 48)) {
      const y = frontY(xx) + rand(4, h * .5);
      tufts += `<path class="tuft" d="M${xx.toFixed(1)} ${y.toFixed(1)}l-3-7M${(xx + 2).toFixed(1)} ${y.toFixed(1)}l0-9M${(xx + 4).toFixed(1)} ${y.toFixed(1)}l3-6"/>`;
    }
    let dots = '';
    for (let k = 0; k < Math.round(w / 30); k++) {
      const xx = rand(0, w), y = frontY(xx) + rand(8, h * .6);
      dots += `<circle cx="${xx.toFixed(1)}" cy="${y.toFixed(1)}" r="${rand(1.4, 2.4).toFixed(1)}" fill="${pick(['#FFFFFF', '#F7BCD0', '#FFE6A8'])}" opacity=".9"/>`;
    }
    svg.innerHTML = `<path d="${path(backY)}" fill="url(#hillBack)"/><path d="${path(frontY)}" fill="url(#hillFront)"/>${tufts}${dots}`;
  }

  function layoutGarden() {
    const ui = $('#garden-ui'), sky = $('#lantern-sky'), ground = $('#ground');
    const uiBottom = ui.offsetTop + ui.offsetHeight;
    const gTop = ground.offsetTop + ground.offsetHeight * .18;
    let top = uiBottom + 6, height = gTop - top;
    if (height < 150) { top = Math.max(70, uiBottom - 90); height = Math.max(110, gTop - top); }
    sky.style.top = `${top}px`;
    sky.style.height = `${height}px`;
    drawHills();
  }

  const SPOTS = [[10, 12], [86, 6], [28, 50], [70, 38], [90, 64], [50, 8]];
  function buildLanterns() {
    const sky = $('#lantern-sky');
    SPOTS.forEach(([lx, ly]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lantern';
      b.setAttribute('aria-label', 'Open a wish lantern');
      b.style.setProperty('--x', `${lx}%`);
      b.style.setProperty('--y', `${ly}%`);
      b.style.setProperty('--dur', `${rand(5.5, 8.5).toFixed(2)}s`);
      b.style.setProperty('--delay', `${(-rand(0, 6)).toFixed(2)}s`);
      b.innerHTML = '<svg viewBox="0 0 40 58" aria-hidden="true"><use href="#i-lantern-full"/></svg>';
      b.addEventListener('click', () => openWish(b));
      sky.append(b);
    });
  }

  let activeLantern = null;
  function openWish(lantern) {
    if (lantern.classList.contains('is-released')) return;
    activeLantern = lantern;
    lantern.classList.add('is-lit');
    $('#wish-text').textContent = CONFIG.wishes[garden.wishIdx % CONFIG.wishes.length];
    garden.wishIdx++;
    Sound.sfx('chime');
    const o = centerOf(lantern);
    FX.sparkles(o.x, o.y, 16, 1);
    Modal.open($('#wish-modal'), $('#wish-release'), releaseLantern);
  }
  function releaseLantern() {
    const l = activeLantern;
    activeLantern = null;
    if (!l) return;
    l.classList.remove('is-lit');
    l.classList.add('is-released');
    const o = centerOf(l);
    FX.sparkles(o.x, o.y, 10, .7);
    Sound.sfx('tink');
    setTimeout(() => {
      l.style.setProperty('--x', `${rand(8, 92).toFixed(1)}%`);
      l.style.setProperty('--y', `${rand(4, 66).toFixed(1)}%`);
      l.classList.remove('is-released');
      l.classList.add('is-arriving');
      setTimeout(() => l.classList.remove('is-arriving'), 2500);
    }, 4200);
  }
  $('#wish-release').addEventListener('click', () => Modal.close());

  function updateTally() {
    const r = garden.roseCount, h = garden.heartCount;
    $('#tally').textContent = `${r} ${r === 1 ? 'rose' : 'roses'} and ${h.toLocaleString()} ${h === 1 ? 'heart' : 'hearts'}, all for you`;
  }
  function hideHint() {
    if (garden.hintSeen) return;
    garden.hintSeen = true;
    $('#ground-hint').classList.add('is-hidden');
  }
  function plantRose(x, y) {
    const bed = $('#rose-bed');
    if (garden.roses.length >= 40) {
      const old = garden.roses.shift();
      old.classList.add('is-wilting');
      setTimeout(() => old.remove(), 750);
    }
    const h = garden.h || $('#ground').clientHeight;
    const s = .62 + clamp(y / h, 0, 1) * .55;
    const set = pick(ROSE_SETS);
    const el = document.createElement('div');
    el.className = 'rose';
    el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;z-index:${Math.round(y)};--s:${s.toFixed(2)};--tilt:${rand(-9, 9).toFixed(1)}deg;--sway:${rand(3.5, 5.5).toFixed(2)}s;--dk:${set.dk};--md:${set.md};--lt:${set.lt};--dp:${set.dp}`;
    el.innerHTML = `<div class="rose-sway">${ROSE_SVG}</div>`;
    bed.append(el);
    garden.roses.push(el);
    garden.roseCount++;
    updateTally();
    Sound.sfx('bloom');
    const gr = $('#ground').getBoundingClientRect();
    const bloomY = gr.top + y - el.offsetHeight * .8;
    setTimeout(() => FX.sparkles(gr.left + x, bloomY, 9, .7), 900);
    if (garden.roseCount > 3) hideHint();
    if (garden.roseCount === 12) setTimeout(() => toast('A dozen roses, just for you'), 1000);
    if (garden.roseCount === 40) setTimeout(() => toast('A whole garden. You deserve every single one'), 1000);
  }
  function roseSpot(xx) {
    const h = garden.h || $('#ground').clientHeight;
    const minY = garden.frontY(xx) + 14;
    return { minY, maxY: Math.max(minY + 4, h - 86) };
  }
  $('#ground').addEventListener('click', e => {
    if (e.target.closest('button')) return;
    const r = e.currentTarget.getBoundingClientRect();
    const xx = clamp(e.clientX - r.left, 10, r.width - 10);
    const { minY, maxY } = roseSpot(xx);
    plantRose(xx, clamp(e.clientY - r.top, minY, maxY));
    hideHint();
  });
  $('#tool-rose').addEventListener('click', () => {
    const w = $('#ground').clientWidth;
    const xx = rand(w * .07, w * .93);
    const { minY, maxY } = roseSpot(xx);
    plantRose(xx, rand(minY, maxY));
    hideHint();
  });

  const MILESTONES = [
    [100, () => `100 hearts, and ${CONFIG.fromName} is only getting started`],
    [300, () => '300 hearts. Still not close to how much you’re loved'],
    [1000, () => '1,000 hearts. Officially the most loved girl in the world'],
  ];
  const heartBtn = $('#tool-hearts');
  let holdDelay = 0, holdTimer = 0;
  function sendHearts(n) {
    const o = centerOf(heartBtn.querySelector('.tool-ico'));
    const before = garden.heartCount;
    FX.rise(o.x, o.y - 12, n);
    garden.heartCount += n;
    Sound.sfx('tink');
    updateTally();
    for (const [at, msg] of MILESTONES) if (before < at && garden.heartCount >= at) toast(msg());
  }
  function stopHold() { clearTimeout(holdDelay); clearInterval(holdTimer); holdDelay = holdTimer = 0; }
  heartBtn.addEventListener('pointerdown', e => {
    if (e.button && e.button !== 0) return;
    sendHearts(12);
    if (!garden.holdTip) { garden.holdTip = true; setTimeout(() => toast('Hold the button to send even more'), 900); }
    stopHold();
    holdDelay = setTimeout(() => { holdTimer = setInterval(() => sendHearts(4), 130); }, 380);
  });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => heartBtn.addEventListener(ev, stopHold));
  heartBtn.addEventListener('contextmenu', e => e.preventDefault());
  heartBtn.addEventListener('click', e => { if (e.detail === 0) sendHearts(12); });

  $('#tool-wish').addEventListener('click', () => {
    const free = $$('.lantern').filter(l => !l.classList.contains('is-released'));
    if (!free.length) { toast('The lanterns are floating back, try again in a moment'); return; }
    openWish(pick(free));
  });

  enter.garden = () => {
    requestAnimationFrame(() => {
      layoutGarden();
      if (garden.autoPlanted) return;
      garden.autoPlanted = true;
      const w = $('#ground').clientWidth;
      [.18, .8, .5].forEach((fx, k) => setTimeout(() => {
        const xx = w * fx + rand(-20, 20);
        const { minY, maxY } = roseSpot(xx);
        plantRose(xx, minY + (maxY - minY) * rand(.2, .7));
      }, 1000 + k * 420));
    });
  };

  /* =============================================================
     7. Cake, candles and the finale
     ============================================================= */

  function drips(x0, x1, yTop, yBase, lens) {
    let d = `M${x0} ${yBase}V${yTop + 8}Q${x0} ${yTop} ${x0 + 8} ${yTop}H${x1 - 8}Q${x1} ${yTop} ${x1} ${yTop + 8}V${yBase}`;
    const n = Math.round((x1 - x0) / 16), w = (x1 - x0) / n;
    for (let i = n - 1; i >= 0; i--) {
      const xa = x0 + (i + 1) * w, xb = x0 + i * w, L = lens[i % lens.length];
      d += `C${xa.toFixed(1)} ${(yBase + L * 1.33).toFixed(1)} ${xb.toFixed(1)} ${(yBase + L * 1.33).toFixed(1)} ${xb.toFixed(1)} ${yBase}`;
    }
    return d + 'Z';
  }
  const CANDLES = [88, 109, 130, 151, 172];
  function buildCake() {
    let hearts = '';
    for (let k = 0; k < 8; k++) hearts += `<path d="${HEART_D}" transform="translate(${(46 + k * 24 - 6.6).toFixed(1)} 158) scale(.55)" fill="${k % 2 ? '#FFF6F8' : '#C95680'}"/>`;
    let pearls = '';
    for (let px = 38; px <= 222; px += 11) pearls += `<circle cx="${px}" cy="198" r="3.1" fill="#FFF8FA"/><circle cx="${px - .9}" cy="197" r="1" fill="#fff"/>`;
    let piping = '';
    for (let px = 76; px <= 184; px += 9) piping += `<circle cx="${px}" cy="129" r="2.7" fill="#F3B0C6"/>`;
    const spr = [[52, 146, 20, '#F4D7A1'], [74, 184, -30, '#FFF6F8'], [98, 148, 50, '#D9C2EE'], [140, 186, 10, '#F4D7A1'], [168, 147, -40, '#FFF6F8'], [196, 182, 30, '#D9C2EE'], [120, 182, 70, '#B8496F'], [214, 150, -20, '#F4D7A1']]
      .map(([x, y, r, c]) => `<rect x="${x}" y="${y}" width="7" height="2.4" rx="1.2" transform="rotate(${r} ${x + 3.5} ${y + 1.2})" fill="${c}"/>`).join('');
    const svg = `<svg viewBox="0 0 260 230" aria-hidden="true">
      <ellipse cx="130" cy="214" rx="122" ry="13" fill="#3A1530" opacity=".22"/>
      <ellipse cx="130" cy="207" rx="120" ry="15" fill="#F2D3DE"/>
      <ellipse cx="130" cy="204" rx="118" ry="13" fill="#FFF5F8"/>
      <rect x="30" y="126" width="200" height="78" rx="12" fill="url(#cakeA)"/>
      ${spr}${hearts}
      <path d="${drips(30, 230, 124, 136, [7, 13, 5, 15, 9, 6, 12, 8, 14, 5, 10, 7])}" fill="#FFF7F9"/>
      <path d="M40 128H220" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
      ${pearls}
      <rect x="70" y="74" width="120" height="58" rx="10" fill="url(#cakeB)"/>
      <path d="${drips(70, 190, 72, 84, [6, 11, 4, 9, 13, 5, 8])}" fill="#F2A7BF"/>
      <path d="M80 76H180" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
      ${piping}
    </svg>`;
    const candles = CANDLES.map((cx, i) =>
      `<button class="candle" type="button" style="left:${(cx / 260 * 100).toFixed(2)}%;--i:${i}" aria-label="Blow out candle ${i + 1}">` +
      `<span class="stick"><span class="flame"></span><span class="smoke"><i></i><i></i><i></i></span></span></button>`).join('');
    $('#cake').innerHTML = svg + candles;
    $$('.candle').forEach(c => c.addEventListener('click', () => blowOut(c)));
  }

  const cakeState = { out: 0, done: false };
  function blowOut(c) {
    if (c.classList.contains('is-out') || cakeState.done) return;
    c.classList.add('is-out');
    c.setAttribute('aria-label', 'Candle blown out');
    cakeState.out++;
    Sound.sfx('puff');
    const o = centerOf(c.querySelector('.flame'));
    FX.sparkles(o.x, o.y, 8, .6);
    const left = CANDLES.length - cakeState.out;
    $('#cake-sub').textContent = left > 0 ? `${left} more to go` : 'Your wish is on its way';
    if (left === 0) celebrate();
  }

  async function celebrate() {
    cakeState.done = true;
    stopMic();
    Sound.celebrate();
    Clouds.gust(4);
    const cake = centerOf($('#cake'));
    setTimeout(() => FX.sparkles(cake.x, cake.y - 40, 30, 1.4), 300);
    await sleep(reduceMotion ? 200 : 1400);
    $('#cake-stage').classList.add('is-done');
    await sleep(reduceMotion ? 100 : 900);
    $('#cake-stage').hidden = true;
    const ft = $('#finale-text');
    ft.hidden = false;
    $('#finale').scrollTop = 0;
    requestAnimationFrame(() => ft.classList.add('is-shown'));
    penTrail($('.f-grand span'), 450, 2300);
    FX.show(10);
    FX.rain(70);
    setTimeout(() => FX.hearts(window.innerWidth / 2, window.innerHeight * .45, 44, 1.3), 1000);
  }

  $('#btn-again').addEventListener('click', e => {
    const o = originOf(e, e.currentTarget);
    FX.show(6);
    FX.rain(60);
    FX.hearts(o.x, o.y, 30, 1.1);
    Sound.sfx('chime');
    Clouds.gust(3);
  });

  $('#btn-replay').addEventListener('click', async e => {
    await go(0, originOf(e, e.currentTarget));
    resetGift();
    resetLetter();
    resetDeck();
    resetCake();
    PL.reset();
    Sound.relax();
    intro();
  });

  function resetCake() {
    cakeState.out = 0;
    cakeState.done = false;
    $$('.candle').forEach((c, i) => { c.classList.remove('is-out'); c.setAttribute('aria-label', `Blow out candle ${i + 1}`); });
    const st = $('#cake-stage');
    st.hidden = false;
    st.classList.remove('is-done');
    const ft = $('#finale-text');
    ft.hidden = true;
    ft.classList.remove('is-shown');
    $('#cake-sub').textContent = 'Close your eyes, make a wish, then tap each candle to blow it out';
  }

  if (CONFIG.replyWhatsApp) {
    const r = $('#btn-reply');
    r.href = `https://wa.me/${String(CONFIG.replyWhatsApp).replace(/\D/g, '')}?text=${encodeURIComponent(CONFIG.replyMessage || '')}`;
    r.hidden = false;
  }

  /* ---------- Blow out the candles with the microphone ---------- */

  const Mic = { stream: null, src: null, raf: 0 };
  async function startMic() {
    const btn = $('#btn-mic');
    if (Mic.stream) { stopMic(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('This browser can’t use the microphone here. Tap the candles instead');
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (err) {
      toast('The microphone isn’t available. Tap the candles instead');
      return;
    }
    const ctx = Sound.context();
    if (!ctx) { stream.getTracks().forEach(t => t.stop()); toast('Tap the candles instead'); return; }
    if (ctx.state === 'suspended') ctx.resume();
    Mic.stream = stream;
    Mic.src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    Mic.src.connect(an);
    const buf = new Float32Array(an.fftSize);
    let hot = 0, last = 0;
    btn.classList.add('is-listening');
    btn.querySelector('span').textContent = 'Listening… blow gently';
    const loop = now => {
      if (!Mic.stream) return;
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      hot = rms > .085 ? hot + 1 : Math.max(0, hot - 1);
      if (hot > 4 && now - last > 200) {
        const next = $$('.candle').find(c => !c.classList.contains('is-out'));
        if (next) { blowOut(next); last = now; }
      }
      Mic.raf = requestAnimationFrame(loop);
    };
    Mic.raf = requestAnimationFrame(loop);
  }
  function stopMic() {
    if (!Mic.stream) return;
    cancelAnimationFrame(Mic.raf);
    Mic.stream.getTracks().forEach(t => t.stop());
    if (Mic.src) Mic.src.disconnect();
    Mic.stream = null;
    Mic.src = null;
    const btn = $('#btn-mic');
    btn.classList.remove('is-listening');
    btn.querySelector('span').textContent = 'Or blow into your microphone';
  }
  $('#btn-mic').addEventListener('click', startMic);
  leave.finale = stopMic;

  /* =============================================================
     Little nods of love
     ============================================================= */

  const baseTitle = document.title;
  document.addEventListener('visibilitychange', () => {
    document.title = document.hidden ? 'Come back, Princess ♡' : baseTitle;
  });
  try {
    console.log(`%cMade with love for ${CONFIG.herName}, by ${CONFIG.fromName}.`, 'font: italic 18px Georgia, serif; color: #B8496F; padding: 6px 0;');
  } catch (e) { /* ignore */ }

  /* =============================================================
     Start
     ============================================================= */

  buildLetter();
  buildDeck();
  buildLanterns();
  buildCake();
  buildConstellation();
  Clouds.resize();
  Sky.resize();
  FX.resize();

  let resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      Clouds.resize();
      Sky.resize();
      FX.resize();
      if (ids[current] === 'garden') layoutGarden();
    }, 160);
  });

  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    Clouds.draw(dt);
    Sky.draw(now / 1000, dt);
    PL.frame(dt, now);
    FX.draw(dt, now);
    Pointer.update();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  intro();
})();
