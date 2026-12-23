// @ts-nocheck
// HOLIDAY GRODIUS: KRAMPUS MODE, the sim side (Matt, 2026-12-22: "on death Krampus drags the ship off in a sack, and the
// next life starts with a lump of coal on the hull that slows you until you shoot it off"). Always on in the holiday
// page (src/holiday/flag.ts); the regular game never calls in.
//  - the take: killPlayer marks where the ship went (G.kr); the 150 f before the respawn are Krampus's (render/xmas/
//    krampus.ts draws him bagging it and dragging it off the left edge). Presentation only: nothing here draws R().
//  - the coal: every new life (resetPlayer with keepGuns, so a respawn and a checkpoint restart, never a fresh run)
//    starts with COAL.hp on the nose. It chokes the main gun: each bolt the gun would fire chips the coal instead
//    (missiles and PYRE still fly), and the ship flies at COAL.slow until it is off. Touch drags are slowed too, or a
//    phone would never feel it. Frame-counted, no R(): the harness never runs this page anyway.
import { $ } from '../state';
import { XW } from './words';
import { xsfx } from './xsfx';

export const COAL = {
  /** bolts it takes to shoot off: ~3.7 s at the bare gun's 7 f cadence, so it outlasts the respawn's 120 f i-frames
   *  by about 100 f, the window where it costs you */
  hp: 32,
  /** the ship's speed while it is on (keyboard, pad and touch drag) */
  slow: .62,
  /** frames the TAKEN banner holds */
  banner: 120,
};

/** killPlayer: Krampus takes the ship where it died (render/xmas/krampus.ts reads G.kr) */
export function krampusTake(G, P) {
  G.kr = { x: P.x, y: P.y };
  G.banner = { text: XW.krampus.taken, sub: XW.krampus.takenSub, col: '#b3121a', t: COAL.banner, ml: COAL.banner };
  xsfx('chain');
  xsfx('sack');
}
/** resetPlayer, on a new life (keepGuns): the coal goes on */
export function coalOn(P) {
  P.coal = COAL.hp;
  P.coalMax = COAL.hp;
  $.G.coalMsg = 1; // the banner waits for the respawn's own (feedAfter): shown by the first fire into it
}
/** fire(): true while the coal takes the bolt (the gun's cooldown still runs) */
export function coalChoke(P) {
  if (!(P.coal > 0)) return false;
  P.coal--;
  P.coalHitT = $.G.t; // the render's chip flash runs 6 f from here (sim clock: no render-side countdown)
  if ($.G.coalMsg) { $.G.coalMsg = 0; $.G.banner = { text: XW.krampus.coal, sub: XW.krampus.coalSub, col: '#cfc3a6', t: 100, ml: 100 }; }
  if (P.coal <= 0) { xsfx('free'); $.G.banner = { text: XW.krampus.coalGone, sub: '', col: '#9fb0c2', t: 70, ml: 70 }; P.coalOffT = $.G.t; } // the render tumbles the last of it off for 24 f
  else xsfx('chip');
  return true;
}
/** the speed factor the coal costs (1 once it is off) */
export const coalK = (P) => (P && P.coal > 0 ? COAL.slow : 1);
