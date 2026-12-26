// @ts-nocheck
// HOLIDAY GRODIUS draw hooks: the one place the shared render code asks for holiday art. Every call site is gated on
// HOLIDAY (src/holiday/flag.ts), so the regular game never reaches this file's tables.
//   xmasFn(k)        a replacement draw for enemy kind k, (c, e) in the entity's local frame, or null
//   xmasOver(c, e)   holiday dressing drawn over enemy e's own art, same local frame and hit-flash filter
//   stage hooks      re-exported from ./stage (the per-stage snow, lights and backgrounds)
//   xmasDrive(b)     the Gravity Drive's dressing, after its own art (render/boss.ts)
// The tables are read at call time, never at load: the render modules sit in an import cycle.
import { drawCalf, drawYeti } from './reskin';
import { MID_X } from './mids';
import { drawDeer, drawTree } from './santakit';
import { BOSS_X, xmasDrive } from './bosses';
export { xmasBack, xmasTerrain, xmasFront, xmasLit } from './stage';
export { xmasDrive };
const OWN = { mutant: drawYeti, hatch: drawCalf, xdeer: drawDeer, xtree: drawTree };
/** a holiday replacement draw for kind k, or null */
export function xmasFn(k) { return OWN[k] || MID_X.rep[k] || BOSS_X.rep[k] || null; }
/** the holiday dressing over e's own art (local frame), if its kind has one */
export function xmasOver(c, e) { const f = MID_X.over[e.k] || BOSS_X.over[e.k]; if (f) f(c, e); }
