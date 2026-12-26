// @ts-nocheck
// SAINT NICK's things (HOLIDAY GRODIUS; santa.ts calls in, tuning _xmas.ts SN): the skeletal REINDEER and their blasts, the
// TREES and their needles, the ORNAMENTS, RUDOLPH's cameo, and the count of threats that keeps the fight fair for a
// first-time player. A helper, not a kind (the underscore keeps it out of index.ts's glob).
//  - the deer and the trees are enemies (kinds `xdeer`, `xtree`), so every gun already hits them. They carry `own` (the
//    boss), `kid: 1` (out of the stage's totals), `upd` and `xk` (enemies/update.ts: their frame, their death).
//  - a blast is a slot in the boss's fixed pool e.bl: SN.blastT frames of a marked ring, then SN.blastF lethal frames.
//  - every piece of a threat carries `th`, its bit in TH; threats() is what santa.ts asks before it starts another one.
// Determinism: R() only for Rudolph's timer (sim, frame-counted); no allocation per frame. Art: render/xmas/santakit.ts.
import { $ } from '../../state';
import { PH, TAU, W, clamp, lerp, rr } from '../../core';
import { ceilAt, enemies, eshots, floorAt } from '../../world';
import { drop, flash, spark } from '../../fx/spawn';
import { MID_ET } from '../mid/roster';
import { endVolley, eshoot, mk, volley } from '../spawn';
import { lob } from '../update';
import { playerHit } from '../../player';
import { SN } from './_xmas';
import { xsfx } from '../../holiday/xsfx';

/** one bit per kind of threat. An attack's bit is up from its tell until the last piece of it can no longer reach the ship */
export const TH = { gift: 1, laugh: 2, coal: 4, spill: 8, run: 16, charge: 16, deer: 32, tree: 64, orn: 128, ru: 256 };
const BLASTS = 8; // the pool: 3 deer + 2 ornaments + the last ones still fading

/** the boss's own state for all of this (santa.ts spawn) */
export function kitInit(e) {
  e.bl = Array.from({ length: BLASTS }, () => ({ t: -1, x: 0, y: 0, r: 0, k: '', th: 0 }));
  e.ru = { t: 0, x: 0, y: 0 };
  e.ruT = SN.ruFirst;
  e.tb = { t: 0, x: 0, y: 0 }; // where the last tree burst, for its strip (render only)
  e.gb = [0, 1, 2].map(() => ({ t: 0, x: 0, y: 0 })); e.gi = 0; // and the last three parcels (SN.giftN's most)
  e.ly2 = PH / 2; e.ls = 1; e.n = 0;
}

/** the threats live now, as TH bits: the attack under way, and any shot, animal, tree or blast not yet past the ship */
export function threats(e) {
  let b = TH[e.st] || 0;
  const px = $.P.x - 12;
  for (let i = 0; i < eshots.length; i++) { const s = eshots[i]; if (s.th && s.x > px) b |= s.th; }
  for (let i = 0; i < enemies.length; i++) { const q = enemies[i]; if (q.own === e && !q.dead && q.x > px) b |= q.th || 0; }
  for (let i = 0; i < BLASTS; i++) { const q = e.bl[i]; if (q.t >= 0 && q.t < SN.blastT + SN.blastF) b |= q.th; }
  if (e.ru.t > 0) b |= TH.ru;
  return b;
}
const bits = (b) => { let n = 0; for (; b; b &= b - 1) n++; return n; };
/** the threats that own a whole lane at the ship's height. THE RUN and Rudolph never share the screen with another of them:
 *  two lanes laid over each other leave a slow ship nowhere to go in time */
const LANES = TH.run | TH.ru | TH.deer;
/** may threat k start now? At most SN.stack[phase] different kinds at once, k included, and the lane rule above */
export function mayStart(e, k) {
  const b = threats(e);
  return bits(b | TH[k]) <= SN.stack[e.ph] && !((TH[k] & LANES) && (b & LANES & ~TH[k]));
}
/** tag the shots added since index n0 with threat k (the look xm too, when given) */
export function tag(n0, k, xm) { for (let i = n0; i < eshots.length; i++) { eshots[i].th = TH[k]; if (xm) eshots[i].xm = xm; } }

const laneY = (x, y, pad) => { const wx = x + $.G.scroll, lo = Math.max(0, ceilAt(wx)) + pad, hi = Math.min(PH, floorAt(wx)) - pad; return clamp(y, lo, Math.max(lo, hi)); };
/** a lane attack's tell: the lane tracks the ship, then locks for its last SN.laneLock frames; the second lane keeps its side */
export function laneTell(e, w, T) {
  if (w === 1) { e.ly = laneY($.P.x, $.P.y, SN.lanePad); e.ls = $.P.y > PH / 2 ? -1 : 1; }
  if (w <= T - SN.laneLock) e.ly = lerp(e.ly, laneY($.P.x, $.P.y, SN.lanePad), .2);
  e.ly2 = laneY($.P.x, e.ly + e.ls * SN.laneGap, SN.lanePad);
}

// ---------------- the blast ----------------
/** a blast at (x, y): its ring shows for SN.blastT frames, then it goes off. now: it goes off this frame (a fuse that was
 *  already showing its ring, or a body the ship flew into) */
export function blast(e, x, y, k, now = false) {
  if (e.dead || e.st === 'dying') return;
  let q = e.bl[0];
  for (let i = 0; i < BLASTS; i++) { if (e.bl[i].t < 0) { q = e.bl[i]; break; } if (e.bl[i].t > q.t) q = e.bl[i]; } // none free: the oldest, long since harmless
  q.t = now ? SN.blastT : 0; q.x = x; q.y = y; q.k = k; q.th = TH[k]; q.r = k === 'orn' ? SN.ornR : SN.deerR;
}
function stepBlasts(e) {
  for (let i = 0; i < BLASTS; i++) {
    const q = e.bl[i];
    if (q.t < 0) continue;
    if (q.t === SN.blastT) {
      flash(q.x, q.y, q.r, 10, '255,150,70');
      for (let j = 0; j < 8; j++) { const a = j * TAU / 8; spark(q.x, q.y, Math.cos(a) * 3, Math.sin(a) * 3, 14, j & 1 ? '#e8dcc0' : '#ff8a3a'); drop(q.x, q.y, Math.cos(a) * 1.8, Math.sin(a) * 1.8, 1.4, 0, 60); }
      $.G.shake = Math.max($.G.shake, 4);
      xsfx('boom');
    }
    if (q.t >= SN.blastT && q.t < SN.blastT + SN.blastF && $.P.alive && ($.P.x - q.x) ** 2 + ($.P.y - q.y) ** 2 < q.r * q.r) playerHit();
    if (++q.t > SN.blastT + SN.blastEnd) q.t = -1;
  }
}

// ---------------- the reindeer ----------------
/** one reindeer cut loose down the lane e.ly; i: its place in the team */
export function looseDeer(e, i) {
  mk('xdeer', e.x - 64, clamp(e.y + 26, 20, PH - 20), { own: e, kid: 1, th: TH.deer, ly: e.ly, fuse: SN.deerFuse - i * SN.deerFuseStep, upd: updDeer, xk: deerDead });
}
function updDeer(e) {
  e.x -= Math.min(SN.deerV, 1 + e.t * .08);
  e.y = lerp(e.y, e.ly + Math.sin(e.t * .35) * 2, .14);
  if (e.t % 4 === 0) spark(e.x + 12, e.y - 6, rr(.3, 1.2), rr(-.8, 0), 9, '#ffcf70'); // the fuse, burning down behind it
  if ($.P.alive && ($.P.x - e.x) ** 2 + ($.P.y - e.y) ** 2 < (e.r + 5) ** 2) { e.dead = true; blast(e.own, e.x, e.y, 'deer', true); return; } // flown into: it goes off
  if (e.t >= e.fuse) { e.dead = true; blast(e.own, e.x, e.y, 'deer', true); } // its ring has shown for the fuse's last SN.blastT frames
}
/** shot down: the carcass drops where it is and its ring starts, so a kill is never an instant blast */
const deerDead = (e) => blast(e.own, e.x, e.y, 'deer');

// ---------------- the trees ----------------
export function launchTree(e, y) {
  mk('xtree', e.x - 58, clamp(e.y + 10, 20, PH - 20), { own: e, kid: 1, th: TH.tree, ly: y, pt: 0, upd: updTree, xk: (q) => needles(q, SN.treeN[0]) });
}
function updTree(e) {
  e.x -= SN.treeV;
  e.y = lerp(e.y, e.ly, .1);
  if (e.t % 5 === 0) spark(e.x + 16, e.y + rr(-3, 3), rr(.4, 1.2), rr(-.3, .3), 10, '#7fae5a');
  if (e.x <= SN.treeX && ++e.pt >= SN.blastT) { e.dead = true; needles(e, SN.treeN[1]); }
}
/** it bursts: a ring of needles. All of them or none (spawn.ts volley: never within 64 px of the ship) */
function needles(e, n) {
  if (e.own.dead || e.own.st === 'dying') return;
  const b = e.own.tb; b.t = $.G.t; b.x = e.x; b.y = e.y;
  for (let j = 0; j < 6; j++) spark(e.x, e.y, rr(-2, 2), rr(-2, 2), 16, '#5f8f45');
  xsfx('rip');
  if (!volley(n, e.x, e.y)) return;
  const n0 = eshots.length;
  for (let i = 0; i < n; i++) eshoot(e.x, e.y, (i + .5) * TAU / n, SN.treeNV, 'spike');
  endVolley();
  tag(n0, 'tree', 'needle');
}

/** a parcel burst here (santa.ts burst): for its strip only */
export function giftMark(e, x, y) { const b = e.gb[e.gi++ % e.gb.length]; b.t = $.G.t; b.x = x; b.y = y; }

// ---------------- the ornaments ----------------
export function throwOrns(e, sx, sy) {
  for (let i = 0; i < SN.ornN; i++) {
    const tx = clamp($.P.x + (i - (SN.ornN - 1) / 2) * SN.ornGap, 24, W - 150), n0 = eshots.length;
    lob(sx, sy, tx, floorAt(tx + $.G.scroll) - 4, SN.giftRise + i * .15);
    tag(n0, 'orn', 'orn');
    if (eshots.length > n0) { eshots[n0].land = ornLand; eshots[n0].own = e; eshots[n0].r = 4; }
  }
}
/** it strikes the floor (or its fuse runs out, santa.ts fuse) and sits there, ringed, until it goes off */
export function ornLand(s) { if (s.xm !== 'orn') return; s.xm = 'gone'; blast(s.own, s.x, s.y - 3, 'orn'); xsfx('tell'); }

// ---------------- Rudolph ----------------
function stepRudolph(e) {
  const r = e.ru;
  if (r.t === 0) {
    if (--e.ruT > 0 || !$.P.alive || e.tr > 0 || e.st === 'charge' || !mayStart(e, 'ru')) return;
    r.t = 1; r.x = W + 40; r.y = laneY($.P.x, $.P.y, SN.lanePad); // the lane is where the ship is, and it never moves after
    xsfx('nose');
    return;
  }
  r.t++;
  if (r.t < SN.ruTell) return;
  if (r.t === SN.ruTell) xsfx('bells');
  r.x -= SN.ruV;
  if ($.P.alive && Math.abs($.P.y - r.y) < SN.ruHw && Math.abs($.P.x - r.x) < SN.ruHx) playerHit();
  if (r.x < -70) { r.t = 0; e.ruT = Math.round(rr(SN.ruEvery[0], SN.ruEvery[1])); }
}

/** once a frame, whatever the boss is doing */
export function kitStep(e) { stepBlasts(e); if (e.t >= SN.enter) stepRudolph(e); }
/** he is dying: everything he let loose goes with him */
export function kitClear(e) {
  for (const q of enemies) if (q.own === e) q.dead = true;
  for (const q of e.bl) q.t = -1;
  e.ru.t = 0; e.ruT = 1e9;
}

// spawn.ts ET rows (MID_ET is that same object): literals only at the top level (load order, src/CLAUDE.md). The deer's HP is
// ~3 and the tree's ~6 hits of the bare gun, so a first-time player can clear a lane they are lined up with
MID_ET.xdeer = { hp: 3, r: 11, gsz: 1, score: 400, bio: 2, eyes: 0, teeth: 1, skull: 0, limbs: 1 };
MID_ET.xtree = { hp: 6, r: 11, gsz: .4, score: 500, bio: 2, eyes: 0, teeth: 0, skull: 0, limbs: 0 };
