// HOLIDAY GRODIUS: a fresh run starts late (Matt, 2026-12-26: friends who will not play for long have to meet SAINT NICK,
// so he has to come at about 80 seconds, not 115). Open Orbit's first part, up to the end of the Saucer's window, is
// skipped the way a checkpoint restore skips it: the script's entries up to there are passed over and the ship gets the
// same empty lead-in. The kit is what that part's pods usually come to (tools/holiday/santa-probe.mjs KITS.starter).
// Descent 1 of a new run only: RESUME, a death's rewind, the deeper descents and the short layout are as they were.
import type { LayoutEntry } from '../layout';

const KIT = { speed: 1, missile: 1, wardLv: 1, shield: 2 };

/** the scroll x a holiday run's script starts from: the first checkpoint past the first stage's midboss window; 0 where
 *  there is none */
export function lateStart(L: LayoutEntry): number {
  const r = L.stages[0], d = r && r.kind === 'orbit' && L.picker ? (r.drift || [])[0] : null;
  const c = d ? (r.cps || []).find((q) => q > d.gapEnd) : null;
  return c == null ? 0 : r.x0 + c;
}
/** put a run that has just been built (flow.ts newGame) at x, `lead` px of empty scroll before it */
export function startLate(G: any, P: any, x: number, lead: number) {
  if (!(x > lead)) return;
  G.scroll = x - lead;
  while (G.si < G.script.length && G.script[G.si].x <= x) G.si++;
  Object.assign(P, KIT);
}
