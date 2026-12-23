// @ts-nocheck
// HOLIDAY GRODIUS stage bosses (src/holiday/flag.ts): the tuning tables for SAINT NICK, EXHUMED (santa.ts, biome slot 0)
// and THE LEAD REINDEER (rudolph.ts, biome slot 1). Placed only when HOLIDAY is set (registry.ts bossFor), so the
// regular game never meets them. A helper, not a kind (the leading underscore keeps it out of index.ts's glob).
// Tells follow ai-code.md: every attack that can kill is telegraphed, the shortest tell here is 36 f (the aimed coal,
// with its line on screen the whole time), everything else >= 44 f, the house minimum for a boss (tier.ts tempo note).
import { $ } from '../../state';
import { ECON, econId } from '../../economy';
import { CAD_FLOOR, cadMul } from '../../rank';
import { tempoK } from '../../tier';

/** SAINT NICK, EXHUMED. Geometry in px from e.(x, y), the belly's centre */
export const SN = {
  z: 1.4, //              the art's scale: every geometry value below is in art px and the sim multiplies it by z
  tx: 110, //              rests this far in from the right edge
  bob: 10, bobF: .021, // the hover's height and rate: dead weight on a cable, not a ship
  r: 40, //               body contact (game px) and the shot radius around the belly
  head: [-6, -38, 13] as const, //  the head: full damage, always (the face is the target)
  belly: [2, 2, 24] as const, //    the belly: x.35 until it splits, then the wound takes full damage
  hide: .35,
  open: .7, //            the split belly: the wound, not the whole target (the first pass melted in 6 s at kit=full)
  trans: .15, //          through a transition (the beat the body convulses)
  split: .55, //          the belly splits at 55%
  enter: 80, //           frames of roll-in before the first attack
  cool: [70, 54], //      idle between attacks per phase (x rank cadMul on long4)
  // the attacks: tell frames (each >= the rule above), then the release
  giftT: 50, giftN: [3, 5], giftRise: 2.2, giftFuse: 150, giftRing: [6, 8], giftV: 1.05,
  laughT: 44, laughN: 3, laughGap: 26, laughRing: [10, 12], laughV: .95,
  coalT: 36, coalLock: 12, coalN: 3, coalSpread: .2, coalV: 1.5,
  spewT: 46, spewF: 70, spewEvery: 4, spewV: 1.25, spewA0: -1.1, spewA1: 1.1,
  chargeT: 56, chargeV: 9, chargeBack: 3.2, //  the sleigh's run along a marked lane, then back in from the right
  dieF: 150,
};
/** THE LEAD REINDEER. Geometry from e.(x, y), the skull's centre */
export const RD = {
  z: 1.3, //              the art's scale, as SN.z
  tx: 118,
  bob: 14, bobF: .017,
  r: 34,
  nose: [-49, 3, 8] as const, //   the nose, on the muzzle's tip: the target, full damage
  hide: .3, //                     the rest of the head, until the hide slips
  hide2: .6, //                    ...and after: the skull shows through
  trans: .15,
  split: .5,
  enter: 90,
  cool: [66, 50],
  beamT: 52, beamF: 54, beamEvery: 3, beamV: 3.4, //  the nose's beam: a marked line, then a stream of shots down it
  antlerT: 44, antlerN: [7, 9], antlerSpread: .16, antlerV: 1.15, // a fan shed off the antlers
  herdT: 60, herdN: [3, 4], //     the herd: small reindeer (drones) called down the lanes, kid: 1
  blinkT: 48, blinkRing: [12, 16], blinkV: 1, //       the nose flares: a ring from the nose
  dieF: 170,
};
const hardOn = () => !!ECON[econId()].hard;
/** the idle between attacks: on long4 the one rank rule (rank.ts cadMul) x the tier's fight tempo, floored at CAD_FLOOR,
 *  as THE KEEPSAKE does; elsewhere the plain table value (both bosses are placed on picker layouts only) */
export const xcd = (base: number) => (hardOn() ? Math.max(CAD_FLOOR, Math.round(base * cadMul($) * tempoK())) : base);
