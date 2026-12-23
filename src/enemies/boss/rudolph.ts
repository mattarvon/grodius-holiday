// @ts-nocheck
// =====================================================================
//  THE LEAD REINDEER: HOLIDAY GRODIUS's second stage boss (biome slot 1; registry.ts bossFor, HOLIDAY only). Matt,
//  2026-12-22: "a Rudolph-head boss". The head alone, the size of a lifeboat, cut off at the neck with the bridle still
//  on, hanging in the dark of the second biome stage. Its nose still burns. It led the sleigh here and it is still
//  leading: the light is how it finds you. Art: render/gross/boss/rudolph.ts. Tuning: ./_xmas.ts RD.
//
//  The nose is the target (full damage); the rest of the head takes x.3 until the hide slips, x.6 after.
//   1 THE LIGHT (100-50%): THE BEAM (52 f: the nose brightens and a thin red line tracks the ship, locked for its last
//     16 f) then a stream down the line for 54 f. THE ANTLERS (44 f: the head tosses back) a fan of tines at the ship.
//     THE HERD (60 f: it bellows) the rest of the team runs in from the right, small and fast (kid: 1, the hatchling
//     sim), one per lane with the lanes the ship is not in.
//     THE HIDE IS SLIPPING (110 f): the hide tears back from the muzzle; the skull shows through
//   2 THE WAY (50-0%): the beam twice in a row (the second re-aims), THE FLARE (48 f: three slow pulses of the nose) a
//     ring from the nose, the antlers and the herd as before, faster.
//   LIGHTS OUT: the nose gutters and goes out, then the head falls.
//  Determinism: R() only in the sim, no allocation in update.
// =====================================================================
import { $ } from '../../state';
import { PH, R, W, clamp, lerp, rr } from '../../core';
import { sfx } from '../../audio';
import { SET } from '../../save';
import { ceilAt, eshots, floorAt } from '../../world';
import { drop, gore, spark, splat } from '../../fx/spawn';
import { clearStage } from '../../stages';
import { banner, eshoot, mk, ring, volley, endVolley } from '../spawn';
import { killEnemy, miniReward } from '../update';
import { defineBoss } from './registry';
import { RD, xcd } from './_xmas';
import { XW } from '../../holiday/words';
import { xsfx } from '../../holiday/xsfx';

// game px, filled at the first spawn (a kind file's top level reads no imported value: the import cycle). RZ: the
// head's scale, art px -> game px (RD.z; the art draws at it too)
let RZ = 1, NOSE = [0, 0, 0];
function geo() { RZ = RD.z; NOSE = RD.nose.map((v) => v * RZ); }
const ORDER = [['beam', 'antler', 'herd', 'beam', 'antler'], ['beam', 'flare', 'antler', 'herd', 'beam', 'flare']];
const TELL = { beam: RD.beamT, antler: RD.antlerT, herd: RD.herdT, flare: RD.blinkT };

/** e.armor: the nose full, the head x.3 (x.6 once the hide slips), x.15 through the slip, nothing once dying. No
 *  damage carries past the 50% cut */
function armor(e, d, hx, hy) {
  if (e.st === 'dying') return 0;
  let m;
  if (e.tr > 0) m = RD.trans;
  else {
    const nx = e.x + NOSE[0], ny = e.y + NOSE[1];
    m = (hx - nx) ** 2 + (hy - ny) ** 2 <= (NOSE[2] + 4) ** 2 ? 1 : e.ph === 0 ? RD.hide : RD.hide2;
  }
  if (e.ph === 0 && d > 0) { const cut = e.max * RD.split, room = Math.max(0, e.hp - cut); if (d * m > room) m = room / d; }
  return m;
}
function hitSnd(_e, m) { if (m < 1) { xsfx('thud'); return true; } return false; }

function rest(e) { e.st = 'idle'; e.wt = 0; e.cool = xcd(RD.cool[e.ph]); }
function startAttack(e) {
  const o = ORDER[e.ph], k = o[e.att++ % o.length];
  e.st = k; e.wt = 0; e.rep = 0;
  if (k === 'beam') { e.ax = $.P.x; e.ay = $.P.y; xsfx('nose'); }
  else if (k === 'herd') xsfx('bellow');
  else if (k === 'antler') xsfx('antler');
  else xsfx('nose');
}

function attack(e) {
  const w = ++e.wt, k = e.st, T = TELL[k], nx = e.x + NOSE[0], ny = e.y + NOSE[1];
  if (k === 'beam' && w <= T - 16) { e.ax = lerp(e.ax, $.P.x, .16); e.ay = lerp(e.ay, $.P.y, .16); } // tracks, then locks
  if (w < T) return;
  switch (k) {
    case 'beam': {
      const f = w - T;
      if (f === 0) xsfx('beam');
      if (f % RD.beamEvery === 0) { const s = eshoot(nx - 4, ny, Math.atan2(e.ay - ny, e.ax - nx), RD.beamV, 'orb'); if (s) s.xm = 'beam'; }
      if (f >= RD.beamF) {
        if (e.ph === 1 && !e.rep) { e.rep = 1; e.wt = 16; e.ax = $.P.x; e.ay = $.P.y; xsfx('nose'); } // the second beam: a fresh aim, the last 36 f of a tell
        else rest(e);
      }
      break;
    }
    case 'antler': {
      // the fan comes off the brow tines, aimed at the ship
      const ax = e.x - 6 * RZ, ay = e.y - 40 * RZ, a = Math.atan2($.P.y - ay, $.P.x - ax), n = RD.antlerN[e.ph];
      if (volley(n, ax, ay)) { for (let i = 0; i < n; i++) eshoot(ax, ay, a + (i - (n - 1) / 2) * RD.antlerSpread, RD.antlerV, 'spike'); endVolley(); }
      for (let i = 0; i < 6; i++) spark(ax + rr(-10, 10), ay + rr(-6, 6), rr(-1, 1), rr(-1, 0), 12, '#b4a07c');
      rest(e);
      break;
    }
    case 'herd': {
      // the rest of the team: one runner per lane, never the ship's own lane (the ship's band is the way through)
      const n = RD.herdN[e.ph], lane = (PH - 40) / (n + 1);
      let k2 = 0;
      for (let i = 0; i < n + 1 && k2 < n; i++) {
        const y = 20 + lane * (i + .5);
        if (Math.abs(y - $.P.y) < lane * .6) continue;
        const wx = W + 16 + $.G.scroll;
        if (y < ceilAt(wx) + 10 || y > floorAt(wx) - 10) continue;
        mk('hatch', W + 16 + k2 * 14, y, { kid: 1, ph: R() * 6.28, vy: 0, xr: 1 }); // xr: drawn as a reindeer (render/xmas/reskin.ts)
        k2++;
      }
      rest(e);
      break;
    }
    case 'flare': {
      ring(nx, ny, RD.blinkRing[e.ph], (e.att % 4) * .2, RD.blinkV, 'orb');
      $.G.shake = Math.max($.G.shake, 3);
      rest(e);
      break;
    }
  }
}

function update(e) {
  e.t2 = (e.t2 || 0) + 1;
  if (e.st === 'dying') return dying(e);
  const wx = e.x + $.G.scroll, lo = Math.min(floorAt(wx - 50), floorAt(wx + 50)) - 50 * RZ, hi = Math.max(ceilAt(wx - 50), ceilAt(wx + 50)) + 72 * RZ;
  const amp = e.ph ? RD.bob * 1.8 : RD.bob;
  e.ry = clamp(PH / 2 + 8 + Math.sin(e.t2 * RD.bobF) * amp, hi, Math.max(hi, lo));
  e.x = lerp(e.x, e.tx, .025);
  e.y = lerp(e.y, e.ry, .06);
  if (e.tr > 0) {
    if (--e.tr === 0) rest(e);
    if (e.tr % 10 === 0) gore(e.x + NOSE[0] + rr(0, 30), e.y + rr(-10, 20), 1.1, { rope: 1, dir: -1 });
    return;
  }
  if (e.ph === 0 && e.hp <= e.max * RD.split + 1e-6) {
    e.ph = 1; e.tr = 110; e.st = 'idle';
    banner(XW.rudolph.split, XW.rudolph.splitSub, '#d4141e', 110);
    xsfx('split');
    gore(e.x + NOSE[0] + 20, e.y, 3, { rope: 4, dir: -1 });
    for (let i = 0; i < 3; i++) splat(rr(80, 400), rr(30, 210), rr(2.5, 3.5));
    $.G.shake = Math.max($.G.shake, 10);
    return;
  }
  if (e.hp <= 1e-6) { e.st = 'dying'; e.wt = 0; e.r = 0; e.hb = null; xsfx('die'); return; }
  if (!$.P.alive || e.t < RD.enter) return;
  if (e.st === 'idle') { if (++e.wt >= e.cool) startAttack(e); }
  else attack(e);
  if (R() < .08) drop(e.x + rr(10, 40) * RZ, e.y + rr(20, 34) * RZ, rr(-.2, .2), rr(.2, .8), 1.2, 0, 70); // the neck still drains
}

function dying(e) {
  e.wt++;
  if (e.wt === 1) { eshots.length = 0; $.G.hitstop = Math.max($.G.hitstop, 10); }
  if (e.wt > 70) { e.y += (e.wt - 70) * .03; e.x += .1; }
  if (e.wt % 14 === 0) { gore(e.x + rr(-30, 30), e.y + rr(-20, 20), 1.2, { rope: 1, dir: -1 }); sfx.squish(); }
  if (e.wt >= RD.dieF) { e.hp = 0; e.r = RD.r; killEnemy(e, -1); }
}

function kill(e) {
  miniReward(e);
  clearStage();
  for (let i = 0; i < 5; i++) splat(rr(80, 400), rr(30, 210), rr(3, 4.5));
  gore(e.x, e.y, 4.5, { rope: 4, eyes: 2, teeth: 4, skull: 1 });
  banner(XW.rudolph.readout, '', undefined, 130);
  $.G.hitstop = Math.max($.G.hitstop, 18);
  $.G.white = SET.flashes ? .6 : .25;
  sfx.roar();
  eshots.length = 0;
}

function spawn(b) {
  geo();
  const e = mk('rudolph', W + 140, PH / 2, {
    tx: W - RD.tx, ry: PH / 2, st: 'idle', wt: 0, cool: 60, att: 0, ph: 0, tr: 0, ax: 0, ay: 0, rep: 0, t2: 0,
    biome: b, title: XW.rudolph.name, armor, hitSnd,
  });
  e.hb = [[NOSE[0], NOSE[1], NOSE[2]], [-24 * RZ, 4 * RZ, 18 * RZ], [12 * RZ, -4 * RZ, 24 * RZ]]; // the nose, the muzzle, the skull
  e.wy = NOSE[1];
  e.ticks = [RD.split];
  $.G.mini = e;
}

defineBoss('rudolph', {
  // HP 280 x depth (x the stage-order term, economy.ts bossOrd, ~1.6 in slot B): one target, the nose, so the fight is
  // about getting a line on it. 380 ran ~90 s at kit=full in the first pass. Literals only at the top level
  et: { hp: 280, r: 34, gsz: 5, score: 18000, bio: 110, eyes: 2, teeth: 4, skull: 1, limbs: 0, big: 1, mini: 1 },
  name: XW.rudolph.name,
  word: XW.rudolph.readout,
  runup: XW.rudolph.runup,
  spawn, update, kill,
  warn: () => { xsfx('warn'); xsfx('bellow'); },
});
