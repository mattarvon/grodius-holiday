// @ts-nocheck
// =====================================================================
//  SAINT NICK, EXHUMED: HOLIDAY GRODIUS's first boss: he ends Open Orbit (registry.ts orbitBoss, HOLIDAY only). Matt,
//  2026-12-22: "a rotting Santa boss". The MERIDIAN found him out past Neptune, still in the sleigh, the harness rotten and
//  most of the reindeer still on it; he has been dead a long time and the cold kept most of him. Played straight (Event Horizon, not a
//  costume): a bloated corpse in a moth-eaten suit, the beard matted dark, one eye gone milky, the sack on his back
//  still full and moving. Art: render/gross/boss/santa.ts. Tuning: ./_xmas.ts SN.
//
//  The face is the target (full damage); the belly takes x.35 until it splits.
//   1 THE ROUNDS (100-55%): THE SACK (50 f tell: the sack heaves, the arm goes in) lobs 2 wrapped parcels at the ship's
//     column; each bursts into a ring where it lands or when its fuse runs out. THE LAUGH (44 f: the belly swells, the
//     jaw drops) three heaves, a ring of teeth on each. THE COAL (44 f: a dashed aim line that tracks, then locks for its
//     last 14 f): a 3-shot fan of coal from the mouth.
//     THE REINDEER (54 f: a lit lane at the ship's height that tracks, then locks) two skeletal reindeer gallop down it,
//     each a bomb on a fuse; shot down, flown into or burnt out, they go off in a ring drawn 46 f ahead. THE TREE (54 f: the
//     same lane) a Christmas tree launched tip-first; it bursts into needles, fewer if it is shot down.
//     HE IS COMING APART (100 f): the belly splits along the old seam; the wound takes full damage from here
//   2 THE SPLIT (55-0%): THE SPILL (46 f: the wound gapes) a stream swept top to bottom across the screen, with gaps;
//     THE SACK with 3 parcels; THE ORNAMENTS (50 f) two glass bombs; three reindeer, two trees;
//     THE RUN (76 f: a hatched lane at the ship's height, tracking, locked for its last 34 f)
//     the sleigh charges along it off the left edge and drifts back in from the right; THE LAUGH.
//   RUDOLPH, now and then: his nose lights a lane for 70 f, then he crosses it. A cameo (_santakit.ts), not in the order.
//   No more than SN.stack threats at once (two before the split): the next attack waits until one is past the ship.
//   OFF THE LIST: he folds in on himself, the sleigh tips, the sack lets go
//  Determinism: R() only in the sim, no allocation in update (the parcel scan walks eshots in place).
// =====================================================================
import { $ } from '../../state';
import { PH, R, TAU, W, clamp, lerp, rr } from '../../core';
import { sfx } from '../../audio';
import { SET } from '../../save';
import { ceilAt, eshots, floorAt } from '../../world';
import { drop, gore, spark, splat } from '../../fx/spawn';
import { clearStage } from '../../stages';
import { aimA, banner, eshoot, mk, ring, volley, endVolley } from '../spawn';
import { killEnemy, lob, miniReward } from '../update';
import { defineBoss } from './registry';
import { SN, xcd } from './_xmas';
import { giftMark, kitClear, kitInit, kitStep, laneTell, launchTree, looseDeer, mayStart, ornLand, tag, throwOrns } from './_santakit';
import { XW } from '../../holiday/words';
import { xsfx } from '../../holiday/xsfx';

// game px, filled at the first spawn: a kind file sits in an import cycle, so its top level reads no imported value
let Z = 1, HEAD = [0, 0, 0], BELLY = [0, 0, 0];
function geo() { Z = SN.z; HEAD = SN.head.map((v) => v * Z); BELLY = SN.belly.map((v) => v * Z); }
/** the attack order per phase, walked in turn (no R(): the fight reads the same every time, as THE KEEPSAKE's does) */
const ORDER = [['gift', 'deer', 'coal', 'tree', 'laugh', 'deer', 'gift', 'tree'], ['deer', 'spill', 'orn', 'run', 'tree', 'laugh', 'gift', 'run', 'coal']];
const TELL = { gift: SN.giftT, laugh: SN.laughT, coal: SN.coalT, deer: SN.deerT, tree: SN.treeT, orn: SN.ornT, spill: SN.spewT, run: SN.chargeT };

/** e.armor (roster.ts midMul): the face full, the belly x.35 until it splits, x.15 through the split, nothing once dying.
 *  No damage carries past the 55% cut (the split always plays). Writes nothing */
function armor(e, d, hx, hy) {
  if (e.st === 'dying') return 0;
  let m;
  if (e.tr > 0) m = SN.trans;
  else {
    const fx = e.x + HEAD[0], fy = e.y + HEAD[1];
    m = (hx - fx) ** 2 + (hy - fy) ** 2 <= (HEAD[2] + 4) ** 2 ? 1 : e.ph === 0 ? SN.hide : SN.open;
  }
  const lim = SN.fast * e.max / 60;
  if (e.rate > lim) m *= lim / e.rate; // more guns still kill him sooner, not in a few seconds (SN.fast)
  if (e.ph === 0 && d > 0) { const cut = e.max * SN.split, room = Math.max(0, e.hp - cut); if (d * m > room) m = room / d; }
  // the last hit leaves a sliver: at 0 hurt() would kill him outright, with no OFF THE LIST beat, and in the middle of THE
  // RUN that is off the screen. update() starts the dying beat from the sliver, once he is back at rest
  if (e.ph === 1 && d > 0) { const room = Math.max(0, e.hp - e.max * SN.end); if (d * m > room) m = room / d; }
  return m;
}
/** e.hitSnd: a wet thud on the suit, the shared hit on the face */
function hitSnd(_e, m) { if (m < 1) { xsfx('thud'); return true; } return false; }

function rest(e) { e.st = 'idle'; e.wt = 0; e.cool = xcd(SN.cool[e.ph]); }
/** the run's lane at the ship's height, never so near an edge that the way past it on that side is shut */
const runLane = () => clamp($.P.y, SN.chargeHw + 24, Math.min(PH, floorAt($.P.x + $.G.scroll)) - SN.chargeHw - 24);
/** where the ship will be when a lob lands: its column now (a lob is aimed, never led) */
function startAttack(e) {
  const o = ORDER[e.ph], k = o[e.att % o.length];
  if (!mayStart(e, k)) return; // too much on screen: the idle holds until something has passed the ship
  e.att++; e.n = 0;
  e.st = k; e.wt = 0;
  if (k === 'coal') { e.ax = $.P.x; e.ay = $.P.y; }
  if (k === 'run') e.ly = runLane();
  xsfx(k === 'laugh' ? 'laugh' : k === 'run' || k === 'deer' ? 'bells' : 'tell');
}

/** a parcel bursts: a ring where it is (the land hook, and the fuse in update). Sim side, no R(): the ring's angle is the
 *  shot's own frame count */
function burst(s) {
  if (!s.xm || s.xm !== 'gift') return;
  s.xm = 'gone';
  const n = SN.giftRing[$.G.mini && $.G.mini.ph ? 1 : 0], y = Math.min(s.y, floorAt(s.x + $.G.scroll) - 3);
  const n0 = eshots.length;
  ring(s.x, Math.max(y, ceilAt(s.x + $.G.scroll) + 3), n, (s.t % 12) * .26, SN.giftV, 'orb');
  tag(n0, 'gift');
  if ($.G.mini && $.G.mini.gb) giftMark($.G.mini, s.x, y - 6);
  for (let k = 0; k < 5; k++) drop(s.x, s.y, rr(-1.4, 1.4), rr(-1.8, -.3), 1.3, 0, 70);
  xsfx('rip');
}
function throwGifts(e) {
  const n = SN.giftN[e.ph], sx = e.x + 20 * Z, sy = e.y - 40 * Z; // out of the sack's mouth
  for (let i = 0; i < n; i++) {
    // across the ship's column, spread so the gaps between the landing rings are the way through
    const tx = clamp($.P.x + (i - (n - 1) / 2) * 46, 20, W - 140), ty = floorAt(tx + $.G.scroll) - 4;
    const n0 = eshots.length;
    lob(sx, sy, tx, ty, SN.giftRise + i * .12);
    if (eshots.length > n0) { const s = eshots[n0]; s.xm = 'gift'; s.land = burst; s.r = 4; tag(n0, 'gift'); }
  }
  e.arm = 1;
}
/** the parcels in flight burst on their fuse (they hang in the air if lobbed over a pit) */
function fuse() {
  for (let i = eshots.length - 1; i >= 0; i--) { const s = eshots[i]; if ((s.xm === 'gift' || s.xm === 'orn') && s.t >= SN.giftFuse) { s.xm === 'orn' ? ornLand(s) : burst(s); eshots[i] = eshots[eshots.length - 1]; eshots.pop(); } }
}

function attack(e) {
  const w = ++e.wt, k = e.st, T = TELL[k];
  if (k === 'coal' && w <= T - SN.coalLock) { e.ax = lerp(e.ax, $.P.x, .2); e.ay = lerp(e.ay, $.P.y, .2); } // tracks, then locks
  if ((k === 'deer' || k === 'tree') && w <= T) laneTell(e, w, T);
  if (k === 'run' && w <= T - SN.chargeLock) e.ly = lerp(e.ly, runLane(), .18);
  if (w < T) return;
  const n0 = eshots.length;
  const mx = e.x + HEAD[0] - 4 * Z, my = e.y + HEAD[1] + 9 * Z; // the mouth
  switch (k) {
    case 'gift': throwGifts(e); rest(e); break;
    case 'orn': throwOrns(e, e.x + 20 * Z, e.y - 40 * Z); e.arm = 1; rest(e); break;
    case 'deer':
      if ((w - T) % SN.deerGap === 0) { looseDeer(e, e.n++); xsfx('whip'); if (e.n >= SN.deerN[e.ph]) rest(e); }
      break;
    case 'tree':
      launchTree(e, e.ly);
      if (SN.treeLanes[e.ph] > 1) launchTree(e, e.ly2);
      xsfx('whip'); rest(e);
      break;
    case 'laugh': {
      const h = (w - T) % SN.laughGap;
      if (h === 0) {
        ring(e.x, e.y, SN.laughRing[e.ph], (w - T) / SN.laughGap * .19, SN.laughV, 'spike'); tag(n0, 'laugh');
        e.heave = 1; xsfx('heave');
        if (R() < .7) drop(mx, my, rr(-1, 0), rr(-.5, .5), 1.4, 0, 80);
      }
      if (w - T >= SN.laughGap * (SN.laughN - 1)) rest(e);
      break;
    }
    case 'coal': {
      const a = Math.atan2(e.ay - my, e.ax - mx);
      if (volley(SN.coalN, mx, my)) {
        for (let i = 0; i < SN.coalN; i++) { const s = eshoot(mx, my, a + (i - 1) * SN.coalSpread, SN.coalV, 'orb'); if (s) s.xm = 'coal'; }
        endVolley(); tag(n0, 'coal');
      }
      xsfx('spit');
      rest(e);
      break;
    }
    case 'spill': {
      const f = w - T;
      if (f % SN.spewEvery === 0) {
        // swept top to bottom across the screen, with a gap every 5th shot: the way through is always there
        const a = Math.PI + lerp(SN.spewA0, SN.spewA1, f / SN.spewF), bx = e.x + BELLY[0] - 10 * Z, by = e.y + BELLY[1];
        if ((f / SN.spewEvery) % 5 !== 4) { const s = eshoot(bx, by, a, SN.spewV, 'orb'); if (s) { s.xm = 'gut'; tag(n0, 'spill'); } }
        if (f % (SN.spewEvery * 3) === 0) drop(bx, by, rr(-1.5, -.3), rr(-.4, .8), 1.5, 0, 90);
      }
      if (f >= SN.spewF) rest(e);
      break;
    }
    case 'run': {
      // the run itself: the sleigh goes along the locked lane, off the left edge
      if (w === T) { e.st = 'charge'; e.wt = 0; e.r = SN.chargeR; xsfx('whip'); $.G.shake = Math.max($.G.shake, 5); }
      break;
    }
  }
}

/** the run: off the left edge along the lane, then back in from the right at the rest height */
function charge(e) {
  e.wt++;
  if (e.cx === 0) {
    e.x -= SN.chargeV; e.y = lerp(e.y, e.ly, .25);
    if ((e.wt & 3) === 0) drop(e.x + 30 * Z, e.y + 26 * Z, rr(.5, 2), rr(-.4, .4), 1.2, 0, 60);
    if (e.x < -150) { e.cx = 1; e.x = W + 150; e.y = e.ry; }
  } else {
    e.x -= SN.chargeBack;
    if (e.x <= e.tx + 2) { e.cx = 0; e.r = SN.r; rest(e); }
  }
}

function update(e) {
  e.t2 = (e.t2 || 0) + 1;
  e.rate += (Math.max(0, e.hp0 - e.hp) - e.rate) / SN.fastF; e.hp0 = e.hp; // HP lost per frame, lately (armor reads it)
  if (e.heave > 0) e.heave = Math.max(0, e.heave - .06);
  if (e.arm > 0) e.arm = Math.max(0, e.arm - .03);
  fuse();
  if (e.st === 'dying') return dying(e);
  kitStep(e);
  if (e.t < SN.enter && e.t % 26 === 0) e.heave = 1; // he comes in laughing (the cue is in spawn)
  if (e.st === 'charge') return charge(e);
  // the hover: dead weight on its cable, kept clear of the terrain
  const wx = e.x + $.G.scroll, lo = Math.min(floorAt(wx - 50), floorAt(wx + 50)) - 58 * Z, hi = Math.max(ceilAt(wx - 50), ceilAt(wx + 50)) + 62 * Z;
  e.ry = clamp(PH / 2 + Math.sin(e.t2 * SN.bobF) * SN.bob, hi, Math.max(hi, lo));
  e.x = lerp(e.x, e.tx, .03);
  e.y = lerp(e.y, e.ry, .08);
  if (e.tr > 0) { if (--e.tr === 0) rest(e); if (e.tr % 9 === 0) gore(e.x + BELLY[0], e.y + BELLY[1], 1.2, { rope: 2, dir: -1 }); return; }
  // the split
  if (e.ph === 0 && e.hp <= e.max * SN.split + 1e-6) {
    e.ph = 1; e.tr = 100; e.att = 0; e.st = 'idle';
    banner(XW.santa.split, XW.santa.splitSub, '#d4141e', 110);
    xsfx('split');
    for (let i = 0; i < 3; i++) splat(rr(80, 400), rr(30, 210), rr(2.5, 3.5));
    gore(e.x + BELLY[0], e.y + BELLY[1], 3, { rope: 5, dir: -1 });
    $.G.shake = Math.max($.G.shake, 10);
    for (const s of eshots) if (s.xm === 'gift' || s.xm === 'orn') s.t = SN.giftFuse - 1; // the parcels in flight go off now
    return;
  }
  if (e.ph === 1 && e.hp <= e.max * SN.end + 1e-6) { e.st = 'dying'; e.wt = 0; e.r = 0; e.hb = null; xsfx('die'); return; }
  if (!$.P.alive || e.t < SN.enter) return;
  if (e.st === 'idle') { if (++e.wt >= e.cool) startAttack(e); }
  else attack(e);
  if (R() < .05) spark(e.x + rr(-34, 34), e.y + rr(-56, 28), 0, rr(.2, .6), 20, '#9a8f7a'); // flakes of him
}

function dying(e) {
  e.wt++;
  if (e.wt === 1) { eshots.length = 0; kitClear(e); $.G.hitstop = Math.max($.G.hitstop, 10); }
  e.y += .25; e.x += .15;
  if (e.wt % 12 === 0) { gore(e.x + rr(-20, 20), e.y + rr(-30, 20), 1.3, { rope: 1, dir: -1 }); sfx.squish(); }
  if (e.wt >= SN.dieF) { e.hp = 0; e.r = SN.r; killEnemy(e, -1); }
}

/** BossSim.kill: the readout, the reward, the stage clear */
function kill(e) {
  miniReward(e);
  clearStage();
  for (let i = 0; i < 5; i++) splat(rr(80, 400), rr(30, 210), rr(3, 4.5));
  gore(e.x, e.y, 4, { rope: 4, eyes: 1, teeth: 3, skull: 1, limbs: 2 });
  banner(XW.santa.readout, '', undefined, 130);
  $.G.hitstop = Math.max($.G.hitstop, 18);
  $.G.white = SET.flashes ? .6 : .25;
  sfx.roar();
  eshots.length = 0;
}

function spawn(b) {
  geo();
  const e = mk('santa', W + 120, PH / 2, {
    tx: W - SN.tx, ry: PH / 2, st: 'idle', wt: 0, cool: 60, att: 0, ph: 0, tr: 0, ax: 0, ay: 0, ly: PH / 2, cx: 0,
    heave: 0, arm: 0, t2: 0, biome: b, title: XW.santa.name, armor, hitSnd,
  });
  e.hb = [[HEAD[0], HEAD[1], HEAD[2]], [BELLY[0], BELLY[1], BELLY[2]]];
  e.wy = HEAD[1]; // the probe bot's aim (tools/boss-probe.mjs: e.y + e.wy): the face
  e.ticks = [SN.split];
  e.rate = 0; e.hp0 = e.hp;
  kitInit(e);
  xsfx('laugh'); // his entrance: Matty's 4.5 s "ho ho ho" over the roll-in. The first laugh attack is the fifth, long after it
  $.G.mini = e;
}

defineBoss('santa', {
  // HP x depth: fitted for the end of Open Orbit (tools/holiday/santa-probe.mjs): 25-45 s for a first-time player at
  // stage-1 power. It was 300 as biome slot 0's boss. Literals only at the top level (load order, src/CLAUDE.md)
  et: { hp: 285, r: 40, gsz: 5, score: 15000, bio: 90, eyes: 1, teeth: 4, skull: 1, limbs: 2, big: 1, mini: 1 },
  name: XW.santa.name,
  word: XW.santa.readout,
  runup: XW.santa.runup,
  spawn, update, kill,
  warn: () => xsfx('warn'),
});
