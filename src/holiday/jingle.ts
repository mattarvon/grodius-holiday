// @ts-nocheck
// HOLIDAY GRODIUS: the music. Jingle Bells (J. Pierpont, 1857, public domain), as a music box found running on a dead
// ship: recognisable, but wrong. No assets: every track is composed here and rendered at runtime in an
// OfflineAudioContext, then encoded to a 16-bit WAV Blob whose object URL src/music.ts streams like any .ogg.
//
// Why it sounds the way it does (the brief: "Nothing cheesy. Do it right." Event Horizon, not a Christmas card):
//  - every melodic note is played twice, by two copies of the instrument detuned 30-40 cents apart, the second a few
//    ms late, so the tune beats against itself. Each note also sags in pitch as it rings (a detune ramp per note).
//  - the whole mix runs through one modulated delay line: slow wow and a faint flutter, a tape that has been in the
//    cold too long. The LFOs are tuned to whole cycles per loop so the wobble is the same at the seam.
//  - the room is a procedural impulse response (seeded noise, darkening as it decays, plus a few long inharmonic
//    modes) so the reverb rings like a steel hull instead of a hall.
//  - sleigh bells become chains: clusters of short inharmonic metal impacts, low-passed and far away, or, in the boss
//    fight, a 16th-note rattle where a hi-hat would be. Bells are church-bell partials (with the minor-third "tierce")
//    so a sustained bell is minor even when the tune is major.
//  - the boss track plays the chorus in G phrygian over a pedal that keeps dropping to the tritone; the title and the
//    stage bed reharmonise G major onto Em / Am / Bm / Fmaj7, so the melody is right and the floor under it is not.
//
// Instruments are not node graphs per note: each (tine, bell, organ, bass, kick, metal, chain, click) is synthesised
// once into a Float32Array and played as an AudioBufferSource sampler (playbackRate for pitch, detune for drift), so
// a track is a few hundred buffer sources plus a handful of oscillators for drones and pads.
//
// Seamless loops: each track is rendered for its loop length L plus a tail, and the tail is folded (added) back onto
// the head, so reverb and ringing notes from the end of the loop sound over its start exactly as when it repeats.
// Sustained drones are made L-periodic (frequencies quantised to whole cycles per loop, noise from a buffer whose
// length divides L) and crossfaded linearly into their own overhang, so after the fold they are continuous too.
// Every event starts at OFF after the loop point, so the seam itself lands on ringing tails, never on an attack.
//
// RNG: a private mulberry32 per track and per instrument (fixed seeds: the same music every time). Never the sim
// RNG (tests/unit/rng-split.test.ts), and no imports at all: this is a leaf.
// Safe in Node and in pages without Web Audio: xmasWarm checks for OfflineAudioContext, Blob and createObjectURL and
// otherwise leaves every track null; nothing here throws out of xmasWarm.

export type XmasTrack = 'xmas-title' | 'xmas-boss' | 'xmas-shop' | 'xmas-over' | 'xmas-stage';

// render order: the title is heard first, a stage next, then whichever of death / the Infirmary comes first; the boss
// is minutes away
const ORDER: XmasTrack[] = ['xmas-title', 'xmas-stage', 'xmas-over', 'xmas-shop', 'xmas-boss'];
const urls: Record<string, string> = {};
let started = false;

/** start rendering every holiday track once (idempotent). Call with a running or suspended AudioContext's sampleRate, or none (defaults 44100). Never throws; on failure tracks just stay null. */
export function xmasWarm(sampleRate?: number): void {
  if (started) return;
  started = true;
  try {
    const OAC = typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext
      : typeof webkitOfflineAudioContext !== 'undefined' ? webkitOfflineAudioContext : null;
    if (!OAC || typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    // render rate: the music bus is low-passed at 3 kHz (audiomix.ts MUSIC_TONE.lpF) and the <audio> element resamples
    // anyway, so 24 kHz (a 12 kHz band) loses nothing audible and halves render time and memory against 44.1/48k.
    // A context slower than that (rare) is matched instead.
    const sr = Math.round(Math.min(RATE, Math.max(8000, +sampleRate || 44100)));
    (async () => {
      for (const name of ORDER) {
        try {
          const pcm = await renderTrack(OAC, name, sr);
          await idle();
          urls[name] = URL.createObjectURL(new Blob([wav(pcm, sr)], { type: 'audio/wav' }));
        } catch (e) { /* this track stays null: music.ts plays silence for it */ }
        await idle();
      }
    })().catch(() => {});
  } catch (e) { /* unsupported: every track stays null */ }
}

/** the object URL of a rendered track, or null while it is still rendering / unsupported */
export function xmasUrl(name: XmasTrack): string | null {
  return urls[name] || null;
}

// ---------------------------------------------------------------------------------------------------------------
// small maths

const TAU = Math.PI * 2;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// the main-thread steps (build a graph, fold and master, encode) are split by a macrotask each so a phone keeps its
// frames while later tracks render under the stage; the render itself runs on the audio thread
const idle = () => new Promise((r) => setTimeout(r, 0));
const RATE = 24000; // the render / WAV rate, see xmasWarm
const OFF = 0.03; // every event sits this far after the loop point (see the header: the seam lands on tails)
const XF = 2; // drone crossfade into its own overhang, s
const TAIL = 8; // rendered past the loop end and folded back, s

// ---------------------------------------------------------------------------------------------------------------
// the melody, G major, as written (MIDI, beats). Bars, so tracks can take phrases.
// G4 67  A4 69  B4 71  C5 72  D5 74  E5 76  D4 62  E4 64  F#4 66
const VERSE = [
  [[62, 1], [71, 1], [69, 1], [67, 1]], // Dash-ing through the
  [[62, 3], [62, 0.5], [62, 0.5]], //       snow, in a
  [[62, 1], [71, 1], [69, 1], [67, 1]], // one-horse o-pen
  [[64, 4]], //                             sleigh,
  [[64, 1], [72, 1], [71, 1], [69, 1]], // o'er the fields we
  [[66, 4]], //                             go,
  [[74, 1], [74, 1], [72, 1], [69, 1]], // laugh-ing all the
  [[71, 4]], //                             way;
  [[62, 1], [71, 1], [69, 1], [67, 1]], // bells on bob-tail
  [[62, 4]], //                             ring,
  [[62, 1], [71, 1], [69, 1], [67, 1]], // mak-ing spir-its
  [[64, 3], [64, 1]], //                    bright, what
  [[64, 1], [72, 1], [71, 1], [69, 1]], // fun it is to
  [[74, 1], [74, 1], [74, 1], [74, 1]], // ride and sing a
  [[76, 1], [74, 1], [72, 1], [69, 1]], // sleigh-ing song to-
  [[67, 4]], //                             night!
];
const CHORUS = [
  [[71, 1], [71, 1], [71, 2]], //                   Jin-gle bells,
  [[71, 1], [71, 1], [71, 2]], //                   jin-gle bells,
  [[71, 1], [74, 1], [67, 1.5], [69, 0.5]], //      jin-gle all the
  [[71, 4]], //                                     way!
  [[72, 1], [72, 1], [72, 1.5], [72, 0.5]], //      Oh what fun it
  [[72, 1], [71, 1], [71, 1], [71, 0.5], [71, 0.5]], // is to ride in a
  [[71, 1], [69, 1], [69, 1], [71, 1]], //          one-horse o-pen
  [[69, 2], [74, 2]], //                            sleigh, hey!
  [[71, 1], [71, 1], [71, 2]],
  [[71, 1], [71, 1], [71, 2]],
  [[71, 1], [74, 1], [67, 1.5], [69, 0.5]],
  [[71, 4]],
  [[72, 1], [72, 1], [72, 1.5], [72, 0.5]],
  [[72, 1], [71, 1], [71, 1], [71, 0.5], [71, 0.5]],
  [[74, 1], [74, 1], [72, 1], [69, 1]], //          one-horse o-pen
  [[67, 4]], //                                     sleigh.
];
// the tune's own harmony, a chord per bar
const VERSE_CH = ['G', 'G', 'G', 'C', 'Am', 'D', 'D', 'G', 'G', 'G', 'G', 'C', 'Am', 'G', 'D', 'G'];
const CHORUS_CH = ['G', 'G', 'G', 'G', 'C', 'G', 'D', 'D', 'G', 'G', 'G', 'G', 'C', 'G', 'D', 'G'];
// ...and the floor that is wrong under it: each chord replaced by its relative or a darker neighbour that still
// holds the melody notes (Em under G holds B, D, G; Fmaj7 under Am turns the E into a cold major seventh)
const DARK = {
  G: { bass: 40, tones: [52, 55, 59] }, //    Em
  C: { bass: 45, tones: [57, 60, 64] }, //    Am
  D: { bass: 47, tones: [50, 54, 59] }, //    Bm
  Am: { bass: 41, tones: [53, 57, 64] }, //   Fmaj7
};
// the music box's own (in-tune, if the box were) chords for the Infirmary waltz
const PLAIN = {
  G: { bass: 55, tones: [59, 62] },
  C: { bass: 48, tones: [64, 67] },
  D: { bass: 50, tones: [66, 69] },
  D7: { bass: 50, tones: [66, 72] },
};
// Jingle Bells in 3/4: each 4/4 bar becomes two waltz bars, long-short-long ("Jin-gle | bells__")
const WALTZ = [
  [71, 2], [71, 1], [71, 3],
  [71, 2], [71, 1], [71, 3],
  [71, 2], [74, 1], [67, 2], [69, 1],
  [71, 6],
  [72, 2], [72, 1], [72, 2], [72, 1],
  [72, 2], [71, 1], [71, 1], [71, 1], [71, 1],
  [71, 2], [69, 1], [69, 2], [71, 1],
  [69, 3], [74, 3],
];
const WALTZ_CH = ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'C', 'C', 'G', 'G', 'D', 'D', 'D', 'D7'];
// G phrygian for the boss: B->Bb, A->Ab, E->Eb, F#->F (G, C, D stay)
const PHRYG = (m) => ([11, 9, 4, 6].includes(((m % 12) + 12) % 12) ? m - 1 : m);
const flat = (bars) => bars.flat();

// ---------------------------------------------------------------------------------------------------------------
// instruments: synthesised once per sample rate into mono Float32Arrays

/** add one exponentially decaying sine (tau 0 = steady) by a rotation recurrence (no sin per sample) */
function partial(d, sr, f, amp, tau, ph = 0) {
  if (f <= 0 || f >= sr * 0.47) return;
  const w = (TAU * f) / sr, cw = Math.cos(w), sw = Math.sin(w), k = tau > 0 ? Math.exp(-1 / (tau * sr)) : 1;
  let c = Math.cos(ph), s = Math.sin(ph), e = amp;
  const stop = amp * 1e-5;
  for (let i = 0; i < d.length; i++) {
    d[i] += e * s;
    const nc = c * cw - s * sw; s = s * cw + c * sw; c = nc;
    e *= k;
    if (e < stop) break;
  }
}
/** short attack ramp (no click), fade the last 4%, peak to 0.9 */
function finish(d, sr, attackMs = 0.5) {
  const a = Math.max(1, Math.floor((attackMs / 1000) * sr));
  for (let i = 0; i < a && i < d.length; i++) d[i] *= i / a;
  const f = Math.floor(d.length * 0.04);
  for (let i = 0; i < f; i++) d[d.length - 1 - i] *= i / f;
  let p = 0;
  for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i]));
  if (p > 0) for (let i = 0; i < d.length; i++) d[i] *= 0.9 / p;
  return d;
}
function noiseBurst(d, sr, r, ms, amp, lp = 0.5, at = 0) {
  const n = Math.floor((ms / 1000) * sr), o = Math.floor(at * sr);
  let y = 0;
  for (let i = 0; i < n && o + i < d.length; i++) { y += lp * (r() * 2 - 1 - y); d[o + i] += y * amp * (1 - i / n) ** 2; }
}

const GEN = {
  // music-box tine at G5: a cantilever's modes are ~1 : 6.27 : 17.5, with a near-unison pair that slowly beats (a
  // tine a hair out of true) and a pluck tick from the pin
  tine(sr) {
    const d = new Float32Array(Math.floor(3.4 * sr)), f = mtof(79), r = mulberry32(101);
    partial(d, sr, f, 1, 2.4, 0);
    partial(d, sr, f * 1.0023, 0.22, 1.8, 1.3);
    partial(d, sr, f * 2, 0.04, 0.5, 0.4);
    partial(d, sr, f * 6.27, 0.3, 0.15, 0.2);
    partial(d, sr, f * 6.31, 0.1, 0.11, 2.1);
    partial(d, sr, f * 11.4, 0.04, 0.04, 0.7);
    noiseBurst(d, sr, r, 4, 0.3, 0.5);
    return finish(d, sr, 0.4);
  },
  // church bell, strike tone G4: hum (an octave below), prime, minor-third tierce, quint, nominal and the upper
  // partials, each doubled a few cents off so the bell warbles as it dies
  bell(sr) {
    const d = new Float32Array(Math.floor(5.5 * sr)), f = mtof(67), r = mulberry32(202);
    const P = [[0.5, 0.35, 4.8], [1, 0.55, 3.2], [1.183, 0.42, 2.6], [1.506, 0.22, 2.0], [2, 0.5, 1.7], [2.514, 0.18, 1.1],
      [2.662, 0.14, 0.9], [3.011, 0.14, 0.7], [4.166, 0.07, 0.4], [5.433, 0.04, 0.25]];
    for (const [ra, a, tau] of P) {
      partial(d, sr, f * ra, a, tau, r() * TAU);
      partial(d, sr, f * ra * 1.0015, a * 0.4, tau * 0.8, r() * TAU);
    }
    noiseBurst(d, sr, r, 6, 0.25, 0.35);
    return finish(d, sr, 0.3);
  },
  // a reed organ at C4, two ranks a few cents apart, steady (the note's gain envelope shapes it)
  organ(sr) {
    const d = new Float32Array(Math.floor(2.6 * sr)), f = mtof(60), r = mulberry32(303);
    const H = [1, 0.65, 0.5, 0.32, 0.38, 0.2, 0.16, 0.22, 0.1, 0.12];
    H.forEach((a, n) => { partial(d, sr, f * (n + 1), a, 0, r() * TAU); partial(d, sr, f * (n + 1) * 1.0035, a * 0.7, 0, r() * TAU); });
    return finish(d, sr, 12);
  },
  // a plucked saw at C2 whose upper harmonics die first: a filter envelope without a filter
  bass(sr) {
    const d = new Float32Array(Math.floor(1.1 * sr)), f = mtof(36);
    for (let n = 1; n <= 48; n++) partial(d, sr, f * n, 1 / n, 0.9 / (1 + 0.35 * (n - 1)), 0);
    return finish(d, sr, 2);
  },
  // a sub kick: a falling sine, driven
  kick(sr) {
    const d = new Float32Array(Math.floor(0.7 * sr)), r = mulberry32(404);
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      ph += (TAU * (44 + 120 * Math.exp(-t / 0.035))) / sr;
      d[i] = Math.sin(ph) * Math.exp(-t / 0.28);
    }
    noiseBurst(d, sr, r, 2, 0.4, 0.6);
    for (let i = 0; i < d.length; i++) d[i] = Math.tanh(2.2 * d[i]) / Math.tanh(2.2);
    return finish(d, sr, 0.2);
  },
  // industrial hits: inharmonic plate partials and a dull noise thud, driven
  metalA: (sr) => metal(sr, 505),
  metalB: (sr) => metal(sr, 606),
  // sleigh bells as chains: short shakes (boss hi-hat) and long drags (distant, settling)
  chainS0: (sr) => chain(sr, 700, 0.25, 6, 0.07, 1800, 4500),
  chainS1: (sr) => chain(sr, 701, 0.25, 7, 0.08, 1800, 4500),
  chainS2: (sr) => chain(sr, 702, 0.25, 5, 0.06, 1800, 4500),
  chainS3: (sr) => chain(sr, 703, 0.25, 8, 0.09, 1800, 4500),
  chainL0: (sr) => chain(sr, 710, 1.6, 28, 1.1, 900, 3500),
  chainL1: (sr) => chain(sr, 711, 1.6, 34, 1.2, 900, 3500),
  // a wind-up mechanism click: a tick of noise, a small steel ring and a wooden knock
  click(sr) {
    const d = new Float32Array(Math.floor(0.06 * sr)), r = mulberry32(808);
    noiseBurst(d, sr, r, 1.5, 0.6, 0.7);
    partial(d, sr, 2900, 0.25, 0.006, 0.3);
    partial(d, sr, 520, 0.35, 0.012, 0.9);
    return finish(d, sr, 0.1);
  },
};
function metal(sr, seed) {
  const d = new Float32Array(Math.floor(1.6 * sr)), r = mulberry32(seed);
  for (let i = 0; i < 9; i++) partial(d, sr, 160 * 2 ** (r() * 4), 0.3 + 0.7 * r(), 0.15 + 0.9 * r(), r() * TAU);
  noiseBurst(d, sr, r, 40, 1.2, 0.3);
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(1.8 * d[i]);
  return finish(d, sr, 0.3);
}
function chain(sr, seed, len, k, spread, fLo, fSpan) {
  const d = new Float32Array(Math.floor(len * sr)), r = mulberry32(seed);
  for (let j = 0; j < k; j++) {
    const at = spread * (j / k) ** 1.5 + r() * 0.01, a = (0.3 + 0.7 * r()) * (1 - (0.6 * j) / k), o = Math.floor(at * sr);
    const seg = d.subarray(o);
    for (let p = 0; p < 3; p++) partial(seg, sr, fLo + fSpan * r(), a * (0.5 + 0.5 * r()), 0.008 + 0.04 * r(), r() * TAU);
    noiseBurst(d, sr, r, 0.6, a * 0.5, 0.8, at);
  }
  return finish(d, sr, 0.1);
}
/** one bar (4 beats) of chain rattle pre-mixed into a buffer: sub = notes per beat, acc = the accent cycle */
function chainBar(sr, spb, seed, sub, acc) {
  const r = mulberry32(seed), n = 4 * sub, d = new Float32Array(Math.floor((4 * spb + 0.3) * sr));
  for (let s = 0; s < n; s++) {
    const src = sample('chainS' + Math.floor(r() * 4), sr), o = Math.floor(((s * spb) / sub + (r() - 0.5) * 0.008 + 0.004) * sr);
    const a = acc[s % acc.length] * (0.75 + 0.5 * r());
    for (let i = 0; i < src.length && o + i < d.length; i++) d[o + i] += src[i] * a;
  }
  return d;
}
const SMP = new Map();
function sample(name, sr) {
  const key = name + '@' + sr;
  let s = SMP.get(key);
  if (!s) { s = GEN[name](sr); SMP.set(key, s); }
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// the per-track kit: buses, reverb, tape, and note helpers over one OfflineAudioContext

function makeIR(ctx, sr, sec, o, seed) {
  const n = Math.floor(sec * sr), b = ctx.createBuffer(2, n, sr), r = mulberry32(seed);
  const pre = o.pre ?? 0.025;
  // the hull: a few long inharmonic modes (shared by both ears, phases differ)
  const modes = [];
  for (let k = 0; k < 7; k++) modes.push([110 * 2 ** (r() * 3.3), 0.4 + r() * 0.6, sec * (0.2 + 0.35 * r())]);
  let energy = 0;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let y = 0;
    for (let i = Math.floor(pre * sr); i < n; i++) {
      const t = i / sr - pre;
      const a = 0.04 + 0.86 * Math.exp(-t * 3 * o.dark); // darker as it decays
      y += a * (r() * 2 - 1 - y);
      d[i] = y * Math.sqrt((2 - a) / a) * Math.exp((-6.9 * t) / sec) * Math.min(1, t / 0.03);
    }
    if (o.metal) {
      const seg = d.subarray(Math.floor(pre * sr));
      for (const [f, a, tau] of modes) partial(seg, sr, f * (ch ? 1.002 : 1), a * o.metal * 0.03, tau, r() * TAU);
    }
    // a few early reflections off near bulkheads
    for (let k = 0; k < 5; k++) { const at = Math.floor((0.007 + r() * 0.05) * sr); if (at < n) d[at] += (r() < 0.5 ? -1 : 1) * (0.2 + 0.3 * r()) * 0.15; }
    for (let i = 0; i < n; i++) energy += d[i] * d[i];
  }
  const g = 1 / Math.sqrt(energy / 2 || 1);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] *= g; }
  return b;
}
function tanhCurve(k) {
  const c = new Float32Array(2048), t = Math.tanh(k);
  for (let i = 0; i < c.length; i++) { const x = (i / (c.length - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / t; }
  return c;
}

function kit(ctx, sr, N, seed, fx) {
  const L = N / sr, end = ctx.length / sr, K = { ctx, sr, N, L, end, rng: mulberry32(seed) };
  const bufs = new Map();
  K.ab = (name, arr) => {
    let b = bufs.get(name);
    if (!b) { const a = arr || sample(name, sr); b = ctx.createBuffer(1, a.length, sr); b.getChannelData(0).set(a); bufs.set(name, b); }
    return b;
  };
  K.qf = (f) => Math.max(1, Math.round(f * L)) / L; // whole cycles per loop
  K.pre = ctx.createGain();
  K.dry = ctx.createGain(); K.dry.connect(K.pre);
  K.vin = ctx.createGain();
  const conv = ctx.createConvolver();
  conv.normalize = false;
  conv.buffer = makeIR(ctx, sr, fx.ir, fx, seed ^ 0x5eed);
  const wet = ctx.createGain(); wet.gain.value = fx.wet;
  K.vin.connect(conv); conv.connect(wet); wet.connect(K.pre);
  // the tape: one modulated delay over the whole mix
  const dl = ctx.createDelay(0.1);
  dl.delayTime.value = 0.03;
  K.lfo = (hz, depth, param) => {
    if (!depth) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = K.qf(hz); g.gain.value = depth;
    o.connect(g); g.connect(param); o.start(0);
  };
  K.lfo(fx.wowHz, fx.wowMs / 1000, dl.delayTime);
  K.lfo(fx.flutHz, fx.flutMs / 1000, dl.delayTime);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(fx.lp || 16000, ctx.sampleRate * .48); lp.Q.value = 0.5; // below Nyquist at the 24 kHz render (no clamp warning)
  K.pre.connect(dl); dl.connect(lp); lp.connect(ctx.destination);

  const biq = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  /** a mixer channel: input gain, optional filters / drive / pan, then dry and a reverb send */
  K.ch = (o = {}) => {
    const inp = ctx.createGain(); inp.gain.value = o.gain ?? 1;
    let n = inp;
    const add = (x) => { n.connect(x); n = x; };
    if (o.hp) add(biq('highpass', o.hp));
    if (o.lp) add(biq('lowpass', o.lp, o.q || 0.7));
    if (o.drive) { const ws = ctx.createWaveShaper(); ws.curve = tanhCurve(o.drive); add(ws); }
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; add(p); }
    if (o.dry !== undefined) { const g = ctx.createGain(); g.gain.value = o.dry; n.connect(g); g.connect(K.dry); } else n.connect(K.dry);
    if (o.send) { const s = ctx.createGain(); s.gain.value = o.send; n.connect(s); s.connect(K.vin); }
    return inp;
  };
  /** play a sampled instrument: base = the sample's MIDI pitch; cents / sag (cents lost over sagT) / dur+rel */
  K.note = (name, base, t, midi, o = {}) => {
    t = Math.max(0, t);
    if (t >= L) t -= L; // wrap: anything past the loop point belongs at its start
    const b = K.ab(name, o.arr), s = ctx.createBufferSource();
    s.buffer = b;
    let rate = 2 ** ((midi - base) / 12) * (o.rate || 1);
    const c0 = o.cents || 0;
    if (s.detune) {
      if (o.sag) { s.detune.setValueAtTime(c0, t); s.detune.linearRampToValueAtTime(c0 - o.sag, t + (o.sagT || 2)); } else if (c0) s.detune.value = c0;
    } else rate *= 2 ** (c0 / 1200);
    s.playbackRate.value = rate;
    const g = ctx.createGain(), lv = o.gain ?? 1, rel = o.rel || 0.08;
    g.gain.setValueAtTime(lv, t);
    const natural = b.duration / rate, lim = end - 0.05 - rel * 5;
    let off = Math.min(o.dur ?? natural, o.max ?? natural, natural);
    let stop = t + natural;
    if (off < natural || t + natural > lim) {
      const tr = Math.max(t, Math.min(t + off, lim));
      g.gain.setValueAtTime(lv, tr);
      g.gain.setTargetAtTime(0, tr, rel);
      stop = Math.min(stop, tr + rel * 5);
    }
    s.connect(g); g.connect(o.out);
    s.start(t);
    s.stop(Math.min(stop, end - 0.01));
  };
  /** an L-periodic source, crossfaded linearly into its own overhang (exact after the fold) */
  K.loopSrc = (node, out, level) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, 0);
    g.gain.linearRampToValueAtTime(level, XF);
    g.gain.setValueAtTime(level, L);
    g.gain.linearRampToValueAtTime(0, L + XF);
    node.connect(g); g.connect(out);
    node.start(0); node.stop(L + XF + 0.05);
  };
  K.loopOsc = (type, f, out, level) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = K.qf(f); K.loopSrc(o, out, level); };
  K.loopNoise = (out, level) => {
    let P = N;
    for (const k of [16, 8, 4, 2]) if (N % k === 0 && N / k >= 2 * sr) { P = N / k; break; }
    const b = ctx.createBuffer(1, P, sr), d = b.getChannelData(0), r = mulberry32(seed ^ 0xa015e);
    for (let i = 0; i < P; i++) d[i] = r() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
    K.loopSrc(s, out, level);
  };
  /** a pad chord: two detuned oscillators per tone, one envelope */
  K.pad = (midis, t, dur, out, o = {}) => {
    const g = ctx.createGain(), lv = o.gain ?? 0.05, att = o.att ?? 1, rel = o.rel ?? 1.5;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(lv, t + att);
    g.gain.setValueAtTime(lv, t + Math.max(att, dur));
    g.gain.setTargetAtTime(0, t + Math.max(att, dur), rel / 3);
    g.connect(out);
    const stop = Math.min(t + Math.max(att, dur) + rel * 1.3, end - 0.01); // 4 time constants: -35 dB
    for (const m of midis) for (const c of o.single ? [o.det ?? 0] : [-(o.det ?? 10), o.det ?? 10]) {
      const osc = ctx.createOscillator(); osc.type = o.type || 'sawtooth';
      osc.frequency.value = mtof(m); osc.detune.value = c + (o.cents || 0);
      osc.connect(g); osc.start(t); osc.stop(stop);
    }
  };
  return K;
}

// ---------------------------------------------------------------------------------------------------------------
// the tracks

const TRACKS = {
  // a music box on the bridge of a dead ship: the verse's first half and the chorus's first half ("...sleigh, hey!",
  // whose D falls back into "Dashing" so it loops as music too), half tempo, over a G drone, a floor of Em/Am/Bm/Fmaj7,
  // two tolls and chains somewhere aft
  'xmas-title': () => {
    const spb = 60 / 72, bars = [...VERSE.slice(0, 8), ...CHORUS.slice(0, 8)], chords = [...VERSE_CH.slice(0, 8), ...CHORUS_CH.slice(0, 8)];
    return {
      len: bars.length * 4 * spb, seed: 0x7171, target: -19,
      fx: { ir: 5, dark: 1.0, metal: 0.35, wet: 0.55, wowHz: 0.23, wowMs: 5.5, flutHz: 5.3, flutMs: 0.05, lp: 9000 },
      build(K) {
        const r = K.rng;
        const A = K.ch({ pan: -0.35, send: 0.7, hp: 180 }), B = K.ch({ pan: 0.4, send: 0.9, hp: 250, lp: 5000 });
        const H = K.ch({ pan: 0.1, send: 0.8, lp: 3000, gain: 0.8 }), P = K.ch({ lp: 650, send: 0.5 });
        const D = K.ch({ lp: 220, send: 0.2 }), W = K.ch({ hp: 300, lp: 900, send: 0.4 });
        const T = K.ch({ lp: 1800, send: 1.0, dry: 0.5 }), C = K.ch({ hp: 700, lp: 2600, send: 1.2, dry: 0.25, pan: 0.5 });
        let b = 0;
        for (const [m, d] of flat(bars)) {
          const t = OFF + b * spb + (r() - 0.5) * 0.03;
          K.note('tine', 79, t, m + 12, { gain: 0.5, cents: -16 + (r() - 0.5) * 8, sag: 12, sagT: 2, out: A });
          K.note('tine', 79, t + 0.019 + r() * 0.012, m + 12, { gain: 0.3, cents: 17 + (r() - 0.5) * 8, sag: 20, sagT: 2.5, out: B });
          b += d;
        }
        chords.forEach((c, i) => {
          const ch = DARK[c], t = OFF + i * 4 * spb;
          K.note('tine', 79, t + 0.01, ch.tones[0] + 12, { gain: 0.22, cents: -22, sag: 10, out: H, max: 3, rel: 0.6 });
          K.note('tine', 79, t + 2 * spb, ch.tones[1] + 12, { gain: 0.14, cents: -9, sag: 10, out: H, max: 2.5, rel: 0.6 });
          K.note('tine', 79, t + 2 * spb + 0.04, ch.tones[2] + 12, { gain: 0.12, cents: -30, sag: 14, out: H, max: 2.5, rel: 0.6 });
          K.pad(ch.tones, t, 4 * spb, P, { type: 'sawtooth', det: 9, att: 1.8, rel: 2.5, gain: 0.03 });
          K.pad([ch.bass], t, 4 * spb, P, { type: 'triangle', det: 4, att: 1.5, rel: 2, gain: 0.08 });
        });
        K.loopOsc('sine', mtof(31), D, 0.35);
        K.loopOsc('sine', mtof(31) + 0.21, D, 0.25); // beats against the first, slow
        K.loopOsc('triangle', mtof(43) * 2 ** (-12 / 1200), D, 0.1);
        K.loopNoise(W, 0.035);
        K.note('bell', 67, OFF, 43, { gain: 0.7, out: T });
        K.note('bell', 67, OFF + 32 * spb, 43, { gain: 0.6, cents: -30, out: T });
        [5.5, 17, 29.5, 41].forEach((at, i) => K.note('chainL' + (i % 2), 60, at + r() * 2, 60, { rate: 0.7 + r() * 0.3, gain: 0.35, out: C }));
      },
    };
  },

  // the boss: four bars of pulse, then the whole chorus in G phrygian on harsh bells and an organ, over a driven sub
  // that keeps dropping to the tritone. 145 bpm, four on the floor, chains as the hi-hat.
  'xmas-boss': () => {
    const spb = 60 / 145, intro = 4, roots = [31, 31, 31, 31, 31, 31, 31, 37, 32, 31, 32, 26, 31, 31, 31, 37, 32, 31, 27, 31];
    return {
      len: roots.length * 4 * spb, seed: 0xb055, target: -17,
      fx: { ir: 2.5, dark: 0.6, metal: 0.5, wet: 0.3, wowHz: 0.2, wowMs: 1.2, flutHz: 0, flutMs: 0, lp: 14000 },
      build(K) {
        const r = K.rng, sr = K.sr;
        const KICK = K.ch({ drive: 3, lp: 5000, send: 0.04, gain: 0.85 }), BASS = K.ch({ drive: 4, lp: 900, send: 0.05, gain: 0.45 });
        const ML = K.ch({ send: 0.4, hp: 150, gain: 0.45, pan: -0.45 }), MR = K.ch({ send: 0.4, hp: 150, gain: 0.45, pan: 0.45 });
        const CHN = K.ch({ hp: 1500, send: 0.2, gain: 0.22 });
        const BEL = K.ch({ send: 0.45, pan: -0.25, hp: 200, drive: 1.5, gain: 0.42 }), BEL2 = K.ch({ pan: 0.3, send: 0.5, hp: 300, gain: 0.28 });
        const ORG = K.ch({ drive: 2.5, lp: 2600, send: 0.3, gain: 0.2 }), DRN = K.ch({ lp: 300, gain: 0.5 });
        const T = K.ch({ lp: 1500, send: 0.8, dry: 0.6, gain: 0.8 });
        // the chain rattle, one pre-mixed bar per variant (fewer nodes): 16ths, accented on the off-beat 8ths
        const barLen = 4 * spb;
        const cbA = chainBar(sr, spb, 91, 4, [0.45, 0.22, 0.8, 0.28]), cbB = chainBar(sr, spb, 92, 4, [0.45, 0.22, 0.8, 0.28]);
        roots.forEach((root, bar) => {
          const t0 = OFF + bar * barLen;
          for (let q = 0; q < 4; q++) K.note('kick', 36, t0 + q * spb, 36, { gain: q === 0 ? 1 : 0.85, out: KICK });
          for (let e = 0; e < 8; e++) K.note('bass', 36, t0 + e * spb / 2, root, { gain: e % 2 ? 1 : 0.5, dur: spb * 0.42, rel: 0.03, out: BASS });
          K.note('metalA', 60, t0 + spb, 60, { gain: 0.8, rate: 0.95 + r() * 0.1, out: ML });
          K.note('metalA', 60, t0 + 3 * spb, 60, { gain: 0.85, rate: 0.9 + r() * 0.1, out: MR });
          for (let s = 0; s < 16; s++) if (r() < 0.1) K.note('metalB', 60, t0 + s * spb / 4, 60, { gain: 0.3, rate: 0.7 + r() * 0.6, out: r() < 0.5 ? ML : MR });
          if (bar >= 1) K.note('chainBar' + (bar % 2), 60, t0 - 0.004, 60, { arr: bar % 2 ? cbB : cbA, out: CHN });
          if (bar % 4 === 0) K.note('bell', 67, t0, bar % 8 ? 37 : 43, { gain: 0.55, out: T });
        });
        let b = intro * 4;
        for (const [m0, d] of flat(CHORUS)) {
          const m = PHRYG(m0), t = OFF + b * spb;
          K.note('bell', 67, t, m, { gain: 0.55, cents: (r() - 0.5) * 6, out: BEL });
          K.note('bell', 67, t + 0.006, m, { gain: 0.35, cents: -38, sag: d >= 2 ? 25 : 8, sagT: d * spb, out: BEL2 });
          K.note('organ', 60, t, m - 12, { gain: 0.4, dur: d * spb * 0.92, rel: 0.06, cents: 12, out: ORG });
          b += d;
        }
        K.loopOsc('sawtooth', mtof(31), DRN, 0.12);
        K.loopOsc('sawtooth', mtof(31) * 2 ** (7 / 1200), DRN, 0.12);
      },
    };
  },

  // the Infirmary: the chorus's first half as a slow waltz on a music box tuned flat, with one bent tooth (every C
  // is sharp), a few missing teeth in the accompaniment, mechanism ticks and a wind-up as it comes round again
  'xmas-shop': () => {
    const spb = 60 / 84, beats = 48;
    return {
      len: beats * spb, seed: 0x5409, target: -21,
      fx: { ir: 2.4, dark: 0.5, metal: 0.15, wet: 0.35, wowHz: 0.18, wowMs: 3, flutHz: 6.1, flutMs: 0.04, lp: 8000 },
      build(K) {
        const r = K.rng, BOX = -28;
        const tooth = (m) => BOX + (m % 12 === 0 ? 22 : 0) + (r() - 0.5) * 24;
        const MB = K.ch({ pan: -0.1, send: 0.6, hp: 200 }), AC = K.ch({ pan: 0.15, send: 0.6, hp: 120, lp: 4000 });
        const CL = K.ch({ pan: 0.3, hp: 1500, send: 0.2, gain: 0.8 }), D = K.ch({ lp: 300 }), W = K.ch({ hp: 400, lp: 1200, send: 0.3 });
        let b = 0;
        for (const [m, d] of WALTZ) {
          const t = OFF + b * spb + (r() - 0.5) * 0.02;
          K.note('tine', 79, t, m + 12, { gain: 0.45, cents: tooth(m), sag: 9, sagT: 2, out: MB });
          K.note('tine', 79, t + 0.014, m + 12, { gain: 0.16, cents: tooth(m) + 31, sag: 15, out: MB });
          b += d;
        }
        WALTZ_CH.forEach((c, i) => {
          const ch = PLAIN[c], t = OFF + i * 3 * spb;
          K.note('tine', 79, t + 0.008, ch.bass, { gain: 0.3, cents: tooth(ch.bass), max: 3, rel: 0.8, out: AC });
          for (const q of [1, 2]) for (const m of ch.tones) if (r() > 0.07) K.note('tine', 79, t + q * spb + r() * 0.015, m, { gain: 0.12, cents: tooth(m), max: 1.6, rel: 0.4, out: AC });
        });
        for (let q = 0; q < beats; q++) K.note('click', 60, OFF + q * spb - 0.012, 60, { gain: 0.06, rate: 0.9 + r() * 0.2, out: CL });
        // the wind-up over the last held note, slowing as the spring takes
        for (let j = 0; j < 9; j++) K.note('click', 60, OFF + (beats - 2.4) * spb + j * (0.11 + j * 0.012), 60, { gain: 0.2, rate: 0.75 + r() * 0.1, out: CL });
        K.loopOsc('sine', mtof(31), D, 0.06);
        K.loopNoise(W, 0.012);
      },
    };
  },

  // game over: the box wound once more, a toll, then "Jingle bells, jingle bells, jingle all the way" running down:
  // each beat longer, each note lower and further out of tune, teeth dropping out, until only the drone is left
  'xmas-over': () => ({
    len: 26, seed: 0x0de4, target: -20,
    fx: { ir: 5.5, dark: 1.1, metal: 0.45, wet: 0.65, wowHz: 0.17, wowMs: 6, flutHz: 4.1, flutMs: 0.06, lp: 7000 },
    build(K) {
      const r = K.rng;
      const MB = K.ch({ pan: -0.15, send: 0.8, hp: 160 }), AC = K.ch({ pan: 0.2, send: 0.8, lp: 3000 });
      const CL = K.ch({ pan: 0.25, hp: 1500, send: 0.3 }), T = K.ch({ lp: 1600, send: 1.0, dry: 0.5 });
      const D = K.ch({ lp: 260, send: 0.3 }), W = K.ch({ hp: 150, lp: 600, send: 0.4 }), C = K.ch({ hp: 600, lp: 2200, send: 1.3, dry: 0.2, pan: -0.5 });
      for (let j = 0; j < 7; j++) K.note('click', 60, OFF + j * (0.15 + j * 0.01), 60, { gain: 0.16, rate: 0.75 + r() * 0.1, out: CL });
      K.note('bell', 67, OFF + 0.02, 43, { gain: 0.75, out: T });
      K.note('bell', 67, OFF + 0.09, 42, { gain: 0.25, cents: -20, out: T });
      const t0 = 1.5 + OFF, spb0 = 0.6, BEATS = 24;
      const time = (b) => t0 + spb0 * (b + 0.035 * b * b);
      const down = (b) => 2 ** ((-(Math.min(1, b / BEATS) ** 1.4) * 7) / 12);
      const play = (m, b, gain, out, extraC = 0) => {
        const t = time(b);
        if (t > 17.5 || r() < Math.max(0, (b - 5) / 30)) return;
        const x = b / BEATS;
        K.note('tine', 79, t, m, { gain: gain * (1 - 0.4 * x), rate: down(b), cents: -18 + extraC + (r() - 0.5) * 10 * (1 + 3 * x), sag: 8 + 60 * x, sagT: 2.5, out });
      };
      let b = 0;
      for (const [m, d] of flat(CHORUS.slice(0, 6))) { play(m + 12, b, 0.5, MB); play(m + 12, b + 0.03, 0.18, MB, 33); b += d; }
      CHORUS_CH.slice(0, 6).forEach((c, i) => play(PLAIN[c].bass + 12, i * 4, 0.24, AC));
      // the drone swells as the box dies and settles back before the loop (held flat across both crossfades)
      D.gain.setValueAtTime(0.45, 0); D.gain.setValueAtTime(0.45, XF);
      D.gain.linearRampToValueAtTime(1, 17); D.gain.linearRampToValueAtTime(0.45, K.L - 0.5);
      K.loopOsc('sine', mtof(31), D, 0.3);
      K.loopOsc('sine', mtof(31) + 0.17, D, 0.25);
      K.loopOsc('sawtooth', mtof(38) * 2 ** (-15 / 1200), D, 0.08);
      K.loopNoise(W, 0.04);
      K.note('chainL0', 60, 13, 60, { rate: 0.6, gain: 0.4, out: C });
      K.note('chainL1', 60, 19, 60, { rate: 0.5, gain: 0.35, out: C });
    },
  }),

  // the stage bed: Em - C - Am - B, a pulse and cold pads; the tune only surfaces in pieces, each on a different,
  // detuned instrument, and the first eight bars are without it
  'xmas-stage': () => {
    const spb = 60 / 110, prog = [
      { bass: 40, tones: [55, 59, 64] }, { bass: 36, tones: [55, 60, 64] }, { bass: 33, tones: [57, 60, 64] }, { bass: 35, tones: [54, 59, 63] },
    ];
    return {
      len: 24 * 4 * spb, seed: 0x57a6, target: -18,
      fx: { ir: 3.5, dark: 0.8, metal: 0.3, wet: 0.4, wowHz: 0.15, wowMs: 2, flutHz: 4.7, flutMs: 0.03, lp: 12000 },
      build(K) {
        const r = K.rng, barLen = 4 * spb;
        const cbA = chainBar(K.sr, spb, 93, 2, [0.3, 0.6]), cbB = chainBar(K.sr, spb, 94, 2, [0.3, 0.6]);
        const BASS = K.ch({ drive: 2, lp: 1100, send: 0.08, gain: 0.5 }), KICK = K.ch({ drive: 1.5, lp: 2500, send: 0.05, gain: 0.55 });
        const P = K.ch({ lp: 1200, send: 0.6 }), AIR = K.ch({ hp: 1500, send: 0.9, dry: 0.4 });
        const M = K.ch({ send: 0.5, hp: 150, gain: 0.3, pan: 0.35 }), CHN = K.ch({ hp: 1600, send: 0.3, gain: 0.14, pan: -0.3 });
        const TA = K.ch({ pan: -0.3, send: 0.7, hp: 200 }), TB = K.ch({ pan: 0.35, send: 0.8, hp: 250, lp: 5000 });
        const D = K.ch({ lp: 200 }), W = K.ch({ hp: 500, lp: 1500, send: 0.4 });
        for (let bar = 0; bar < 24; bar++) {
          const ch = prog[Math.floor(bar / 2) % 4], t0 = OFF + bar * barLen;
          for (let e = 0; e < 8; e++) K.note('bass', 36, t0 + e * spb / 2, ch.bass, { gain: e % 2 ? 0.9 : 0.5, dur: spb * 0.4, rel: 0.04, out: BASS });
          if (bar >= 4) for (const q of [0, 2]) K.note('kick', 36, t0 + q * spb, 36, { gain: 0.8, out: KICK });
          if (bar >= 8 && bar % 2) K.note('metalA', 60, t0 + 3 * spb, 60, { gain: 0.5, rate: 0.6 + r() * 0.1, out: M });
          if (bar >= 8) K.note('chainBar' + (bar % 2), 60, t0 - 0.004, 60, { arr: bar % 2 ? cbB : cbA, out: CHN });
          if (bar % 2 === 0) {
            K.pad(ch.tones, t0, 2 * barLen, P, { type: 'sawtooth', det: 12, att: 0.8, rel: 1.2, gain: 0.03 });
            K.pad(ch.tones.map((m) => m + 24), t0 + 0.4, 2 * barLen, AIR, { type: 'sine', det: 6, single: true, att: 1.5, rel: 1.5, gain: 0.02 });
          }
        }
        // the fragments
        const frag = (bars, startBar, fn) => { let b = 0; for (const [m, d] of flat(bars)) { fn(m, OFF + startBar * barLen + b * spb, d, b); b += d; } };
        const tines = (m, t, d, b) => {
          K.note('tine', 79, t, m + 12, { gain: 0.32, cents: -15, sag: 10 + b * 2, out: TA });
          K.note('tine', 79, t + 0.021, m + 12, { gain: 0.2, cents: 19, sag: 18 + b * 2, out: TB });
        };
        const bells = (m, t, d) => {
          K.note('bell', 67, t, m, { gain: 0.3, cents: 4, out: TA });
          K.note('bell', 67, t + 0.008, m, { gain: 0.2, cents: -30, sag: 20, sagT: d * spb, out: TB });
        };
        frag(CHORUS.slice(0, 2), 8, tines); //   jingle bells, jingle bells (over Em)
        frag(CHORUS.slice(2, 4), 12, bells); //  jingle all the way (over Am)
        frag(CHORUS.slice(4, 6), 18, tines); //  oh what fun it is to ride in a (over C)
        frag([CHORUS[6], [[69, 4]]], 22, bells); // one-horse open sleigh__ (over B, no "hey")
        K.loopOsc('sine', mtof(28), D, 0.2);
        K.loopNoise(W, 0.02);
      },
    };
  },
};

// ---------------------------------------------------------------------------------------------------------------
// render, fold, master

function startRender(ctx) {
  return new Promise((res, rej) => {
    let done = false;
    ctx.oncomplete = (e) => { if (!done) { done = true; res(e.renderedBuffer); } };
    try {
      const p = ctx.startRendering();
      if (p && p.then) p.then((b) => { if (!done) { done = true; res(b); } }, rej);
    } catch (e) { rej(e); }
  });
}

async function renderTrack(OAC, name, sr) {
  const def = TRACKS[name]();
  const N = Math.round(def.len * sr), tail = Math.round(TAIL * sr);
  const ctx = new OAC(2, N + tail, sr);
  const K = kit(ctx, sr, N, def.seed, def.fx);
  await idle();
  def.build(K);
  const buf = await startRender(ctx);
  await idle();
  // fold the overhang back onto the head: this is the loop as it sounds on its second time round
  const chs = [];
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c), o = new Float32Array(N);
    o.set(d.subarray(0, N));
    for (let i = N; i < d.length; i++) o[(i - N) % N] += d[i];
    chs.push(o);
  }
  // loudness: RMS to the track's target (about -18 dBFS), then a soft knee that keeps peaks at -1 dBFS. Memoryless,
  // so it cannot open a seam.
  let ss = 0;
  for (const o of chs) for (let i = 0; i < N; i++) ss += o[i] * o[i];
  const rms = Math.sqrt(ss / (2 * N)) || 1e-9, g = 10 ** (def.target / 20) / rms;
  const K0 = 0.5, CEIL = 0.891, span = CEIL - K0;
  for (const o of chs) for (let i = 0; i < N; i++) {
    const x = o[i] * g, a = Math.abs(x);
    o[i] = a <= K0 ? x : Math.sign(x) * (K0 + span * Math.tanh((a - K0) / span));
  }
  return chs;
}

/** 16-bit PCM WAV, header written by hand */
function wav(chs, sr) {
  const nc = chs.length, n = chs[0].length, bytes = n * nc * 2, ab = new ArrayBuffer(44 + bytes), v = new DataView(ab);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * nc * 2, true); v.setUint16(32, nc * 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, bytes, true);
  const pcm = new Int16Array(ab, 44, n * nc); // little-endian on every platform this runs on
  for (let c = 0; c < nc; c++) {
    const d = chs[c];
    for (let i = 0, j = c; i < n; i++, j += nc) { const x = d[i]; pcm[j] = x >= 1 ? 32767 : x <= -1 ? -32768 : Math.round(x * 32767); }
  }
  return ab;
}
