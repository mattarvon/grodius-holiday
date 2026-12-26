// @ts-nocheck
// HOLIDAY GRODIUS stage bosses (src/holiday/flag.ts): the tuning tables for SAINT NICK, EXHUMED (santa.ts, the end of Open Orbit)
// and THE LEAD REINDEER (rudolph.ts, biome slot 1). Placed only when HOLIDAY is set (registry.ts orbitBoss, bossFor), so the
// regular game never meets them. A helper, not a kind (the leading underscore keeps it out of index.ts's glob).
// Tells follow ai-code.md: every attack that can kill is telegraphed, every tell here is >= 44 f, the house minimum for a
// boss (tier.ts tempo note). SAINT NICK is the first boss a player meets, at stage-1 power, many of them for the first time
// (Matt, 2026-12-26): his numbers are fitted for that with tools/holiday/santa-probe.mjs.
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
  // The kit a player brings to the end of Open Orbit is all or nothing (santa-probe run: a bare ship, or two guns and a
  // WRAITH), 1 : 3 in damage. HP alone cannot give both 25-45 s, so damage faster than `fast` of his HP a second counts
  // for less (x fast / the recent rate, read over fastF frames: twice the guns is ~1.4x the speed). A bare ship never
  // reaches it. At 285 HP: bare ~40 s, the full Orbit kit ~25 s; without it the full kit took 12-20 s
  fast: .028, fastF: 90,
  enter: 80, //           frames of roll-in before the first attack
  cool: [70, 56], //      idle between attacks per phase (x rank cadMul on long4)
  stack: [2, 3], //       how many different threats may be live at once per phase (_santakit.ts threats): a first-time
  //                      player reads two things at a time, three once the fight has taught them all
  // the attacks: tell frames (each >= the rule above), then the release
  giftT: 50, giftN: [2, 3], giftRise: 2.2, giftFuse: 150, giftRing: [6, 7], giftV: 1, // was 3 / 5 parcels as a biome boss
  laughT: 44, laughN: 3, laughGap: 26, laughRing: [8, 10], laughV: .95, // was 10 / 12 teeth a heave
  coalT: 44, coalLock: 14, /* was 36 / 12 in a biome slot; the house 44 here */ coalN: 3, coalSpread: .2, coalV: 1.5,
  spewT: 46, spewF: 70, spewEvery: 4, spewV: 1.25, spewA0: -1.1, spewA1: 1.1,
  // the run: its lane locks for chargeLock frames, then ~30 f of travel: a bare ship (1.25 px/f) that reacts in ~25 f still
  // clears chargeHw, the lane's true half height (contact is chargeR + 4). Was 56 / 16 with a lane drawn narrower than he is
  chargeLock: 34, chargeR: 32, chargeHw: 36,
  chargeT: 76, chargeV: 9, chargeBack: 3.2, //  the sleigh's run along a marked lane, then back in from the right
  // THE REINDEER (_santakit.ts): cut loose down a marked lane, each a bomb on a visible fuse
  deerT: 54, deerN: [2, 3], deerGap: 36, //   the tell, how many, frames between them
  deerV: 2.3, deerFuse: 92, deerFuseStep: 14, // px/f; the fuse from its release: the first goes off ~100 px from the left
  //                                         edge, each one after it a little shorter, so the lane is not one spot twice
  deerR: 34, //                              the blast's radius, drawn at its true size for blastT frames first
  // THE TREES: launched tip-first down one lane (two from the split), slow and shootable
  treeT: 54, treeLanes: [1, 2], treeV: 1.35,
  treeX: 170, //                             past this x it shakes for blastT frames, then bursts (~x 110)
  treeN: [5, 8], treeNV: .9, //              needles when shot down / when left to burst: shooting it is the better answer
  // both lanes: they track the ship, then lock for the last laneLock frames; the second one sits laneGap to the roomier side
  laneLock: 18, laneGap: 66, lanePad: 20,
  // THE ORNAMENTS (from the split): glass, lobbed; where one lands it sits in its ring for blastT frames, then goes off
  ornT: 50, ornN: 2, ornGap: 84, ornR: 30,
  // every blast: the ring's tell (the ship crosses deerR in ~28 f at its slowest), its lethal frames, its fade
  blastT: 46, blastF: 6, blastEnd: 26,
  // RUDOLPH: a cameo, not an attack in the order. His nose lights the lane, then he crosses it back to front
  ruFirst: 560, ruEvery: [620, 980], //      frames to the first pass, then between passes (R(), sim)
  ruTell: 70, ruV: 6.5, ruHw: 15, ruHx: 24, // the lit lane's frames; px/f; his half height and half length for contact
  end: .002, //           the last hit leaves this much of his HP: he dies on the dying beat, never outright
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
