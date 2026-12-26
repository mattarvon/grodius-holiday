// @ts-nocheck
// HOLIDAY GRODIUS one-shots: synthesized on the game's own bus (audio.ts tone / nz / route), so mute, the compressor and
// the reverb apply, and they do nothing with no running context (the harness, a locked phone). Audio only: no R(), no
// sim state; variation comes from a local counter hash, never Math.random (rng-split.test.ts).
// The bells are the mode's signature: struck-bell partials (1, 2.76, 5.40, 8.93 x f, the classic inharmonic set), every
// strike doubled 22-38 cents flat so the pair beats against itself: a sleigh bell left out in the cold too long, never a
// clean jingle. The tone pass (D39) holds for everything else: no clean blip above ~1.2 kHz, dull and wet.
import { AU, BANK, nz, sample, thr, tone } from '../audio';
import { duckMusic } from '../music';

let n = 0;
/** a cheap deterministic 0..1 per call (audio-only variation) */
const h = () => { n = (n + 1) | 0; const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const PART = [[1, 1, .9], [2.76, .45, .5], [5.4, .22, .28], [8.93, .1, .16]]; // ratio, level, decay share

/** one struck bell at f (Hz), detuned twin included, `vol` peak, `dur` s, `at` s from now */
export function bell(f: number, vol = .05, dur = 1.2, at = 0, wet = .45) {
  const cents = 22 + 16 * h(), f2 = f * Math.pow(2, -cents / 1200);
  for (const [r, l, d] of PART) {
    tone({ type: 'sine', f: f * r, f2: f * r * .996, dur: dur * d, vol: vol * l, a: .002, wet, at });
    tone({ type: 'sine', f: f2 * r, f2: f2 * r * .993, dur: dur * d * .9, vol: vol * l * .8, a: .002, wet, at: at + .007 });
  }
}
/** a sleigh-bell rattle: a fistful of small bells shaken, dark and loose, `k` strikes over `len` s */
export function rattle(vol = .035, k = 7, len = .35, at = 0) {
  for (let i = 0; i < k; i++) bell(1180 + 420 * h(), vol * (.6 + .4 * h()), .28, at + len * (i / k) + .02 * h(), .3);
  nz({ f: 5200, dur: len, vol: vol * .5, ft: 'bandpass', q: 2.5, wet: .2, at }); // the shells' hiss
}

let titleSaid = false;
/** the title's holiday line (src/sfx/xmas-title/), once per launch: after SLAB's GRODIUS, over the title music, which
 *  ducks under it. step.ts asks every title frame until the clip is decoded and plays. Audio only */
export function xmasTitleLine() {
  const L = BANK['xmas-title'];
  if (titleSaid || !L?.length || !AU.c) return;
  const at = Math.max(0, (AU.voice?.t1 ?? 0) - AU.c.currentTime) + .25;
  if (!sample('xmas-title', { vol: 1, spread: 0, wet: .1, at, prio: true })) return;
  titleSaid = true;
  duckMusic(at + 3.4); // the words; the reverb tail rings out over the music coming back
}
const OK = () => AU.c && AU.c.state === 'running';
/** the named holiday cues the bosses, Krampus and the coal call (src/enemies/boss/santa.ts, rudolph.ts; holiday/krampus.ts) */
export function xsfx(k: string) {
  if (!OK() || thr('x' + k, k === 'thud' ? 70 : k === 'chip' ? 45 : 90)) return;
  // Matty's recording (src/sfx/xmas-<cue>/) replaces the synth cue. The laugh is one take over the whole attack, so it
  // never overlaps itself (solo), and the synth's three barks (heave) stay out from under it
  if (sample('xmas-' + k, { vol: 1, spread: .04, wet: .2, prio: true, solo: k === 'laugh' })) return;
  if (k === 'heave' && BANK['xmas-laugh']?.length) return;
  switch (k) {
    case 'warn': // a funeral toll: one low bell, its twin flat, then the rattle far off
      bell(196, .13, 3.4, 0, .7); bell(98, .08, 4, .05, .7); rattle(.025, 9, 1.1, 1.2); break;
    case 'tell': rattle(.03, 5, .25); break;
    case 'bells': rattle(.05, 12, .6); bell(392, .05, .9); break;
    case 'laugh': // the belly fills: a low formant swell, not a voice
      tone({ type: 'sawtooth', f: 70, f2: 52, dur: .7, vol: .07, lp: 320, q: 4, a: .25, wet: .35 });
      nz({ f: 380, f2: 180, dur: .7, vol: .06, ft: 'bandpass', q: 3, a: .3, wet: .3 }); break;
    case 'heave': // one heave of it: a wet bark through a closed throat
      tone({ type: 'sawtooth', f: 92, f2: 48, dur: .32, vol: .1, lp: 420, q: 6, wet: .3 });
      nz({ f: 600, f2: 200, dur: .22, vol: .08, ft: 'bandpass', q: 2, wet: .25 }); break;
    case 'thud': nz({ f: 260, dur: .07, vol: .06, ft: 'lowpass', wet: .08 }); break;
    case 'rip': // a sodden parcel tearing
      nz({ f: 1800, f2: 600, dur: .16, vol: .07, ft: 'bandpass', q: 1.5, wet: .15 });
      nz({ f: 300, dur: .12, vol: .07, ft: 'lowpass', wet: .1, at: .03 }); break;
    case 'boom': // a reindeer or an ornament going off: a dull thump, then bone and glass
      nz({ f: 420, f2: 60, dur: .4, vol: .15, ft: 'lowpass', wet: .3 }); tone({ type: 'triangle', f: 80, f2: 32, dur: .35, vol: .12, lp: 260, wet: .2 });
      nz({ f: 2350, f2: 900, dur: .18, vol: .05, ft: 'bandpass', q: 2, wet: .3, at: .04 }); break;
    case 'spit': nz({ f: 900, f2: 300, dur: .14, vol: .08, ft: 'bandpass', q: 2, wet: .15 }); break;
    case 'whip': // the harness snapping taut, the runners on ice
      nz({ f: 3000, f2: 500, dur: .12, vol: .09, ft: 'bandpass', q: 1, wet: .2 });
      nz({ f: 800, f2: 1600, dur: .9, vol: .04, ft: 'bandpass', q: 5, wet: .3, at: .1 }); rattle(.04, 10, .8, .05); break;
    case 'split': // the seam lets go
      tone({ type: 'sawtooth', f: 60, f2: 30, dur: 1.2, vol: .12, lp: 300, wet: .4 });
      nz({ f: 700, f2: 120, dur: .9, vol: .12, ft: 'lowpass', wet: .4 }); bell(147, .08, 2.6, .2, .7); break;
    case 'die': bell(131, .12, 5, 0, .8); bell(139, .07, 5, .02, .8); rattle(.03, 14, 2.4, .4); break;
    case 'nose': // the nose winding up: a held, sick hum that rises
      tone({ type: 'sawtooth', f: 110, f2: 220, dur: .85, vol: .05, lp: 700, q: 8, a: .4, wet: .4 });
      tone({ type: 'sawtooth', f: 113, f2: 214, dur: .85, vol: .04, lp: 700, q: 8, a: .4, wet: .4 }); break;
    case 'beam': nz({ f: 900, dur: .5, vol: .07, ft: 'bandpass', q: 9, wet: .35 }); tone({ type: 'square', f: 55, dur: .5, vol: .05, lp: 200, wet: .2 }); break;
    case 'bellow': // the reindeer's call: two saws a tritone apart, sagging
      tone({ type: 'sawtooth', f: 160, f2: 90, dur: 1.1, vol: .07, lp: 800, q: 3, a: .08, wet: .5 });
      tone({ type: 'sawtooth', f: 226, f2: 128, dur: 1.1, vol: .05, lp: 800, q: 3, a: .08, wet: .5 }); break;
    case 'antler': nz({ f: 1400, f2: 500, dur: .2, vol: .08, ft: 'bandpass', q: 3, wet: .2 }); tone({ type: 'triangle', f: 300, f2: 140, dur: .15, vol: .05, lp: 900, wet: .2 }); break;
    case 'chain': // Krampus: chains dragged over plate
      for (let i = 0; i < 6; i++) nz({ f: 2200 + 900 * h(), dur: .06, vol: .06, ft: 'bandpass', q: 6, wet: .3, at: i * .09 + .03 * h() });
      rattle(.04, 8, .9, .1); break;
    case 'sack': // the sack closing over the ship
      nz({ f: 500, f2: 150, dur: .5, vol: .1, ft: 'lowpass', wet: .3 }); tone({ type: 'sawtooth', f: 48, f2: 36, dur: .9, vol: .08, lp: 200, wet: .4 }); break;
    case 'coal': tone({ type: 'triangle', f: 90, f2: 60, dur: .3, vol: .1, lp: 400, wet: .2 }); nz({ f: 1200, dur: .1, vol: .06, ft: 'bandpass', q: 2, wet: .15 }); break;
    case 'chip': nz({ f: 1500 + 500 * h(), dur: .04, vol: .05, ft: 'bandpass', q: 4, wet: .1 }); break;
    case 'free': rattle(.04, 9, .5); bell(523, .05, 1.4, .05); break;
  }
}
