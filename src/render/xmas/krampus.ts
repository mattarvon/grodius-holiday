// @ts-nocheck
// HOLIDAY GRODIUS: KRAMPUS MODE, the look (sim: holiday/krampus.ts). The 150 frames between a death and the respawn
// (G.deadT counts them down) are his:
//    0-14   a sack drops over the wreck and cinches shut
//   14-40   it thrashes where the ship died; a chain pays out from the dark at the left edge and hooks its neck
//   28-60   he leans in from the left edge: a gaunt black shape, a goat's skull face, horns curling back, the long tongue
//   50-138  he hauls it in hand over hand, the sack jerking left at each pull and dragging a smear behind it
//  120-150  he goes back into the dark with it
// The coal: a lump of it rammed onto the ship's nose, smaller as it is shot down, chips flying off each hit, an ember in
// its cracks. Both bake once (render/xmas/paint.ts, seeded); posed per frame from G.deadT, $.T and P.coal. Render only:
// no RNG at draw, no allocation per frame. Screen-space: the world's shake applies (drawn inside drawWorld's translate).
import { $ } from '../../state';
import { PH, W, ctx } from '../../core';
import { glow, drawChain, light } from '../util';
import { PAL, blotch, drip, ell, layer, seeded, shade, speck, strands } from './paint';

const S = 2, DEAD = 150;
let K = null, SACK = null, COALC = null;

function bakeKrampus() {
  const { c, x } = layer(110 * S, 170 * S), r = seeded(90);
  x.scale(S, S); x.translate(50, 70); // his right hand, the one on the chain, is at (52, 12)
  const fur = '#17121a', furL = '#3e3540'; // near-black with a cold cast, so he reads against space
  // the body: tall, stooped, hair hanging off him in hanks; the far arm with the birch switch
  x.fillStyle = fur; x.beginPath(); x.moveTo(-30, -40); x.quadraticCurveTo(-8, -58, 14, -42); x.quadraticCurveTo(30, -20, 26, 30); x.quadraticCurveTo(20, 70, 6, 96); x.lineTo(-40, 96); x.quadraticCurveTo(-48, 40, -30, -40); x.fill();
  x.save(); x.clip(); strands(x, r, -50, -50, 30, 96, 380, furL, 9, Math.PI / 2 + .1, .5, 1); strands(x, r, -50, -50, 30, 96, 120, '#050404', 9, Math.PI / 2, .4, 1.2); x.restore();
  for (let i = 0; i < 14; i++) { x.strokeStyle = i & 1 ? fur : furL; x.lineWidth = 1.4; const hx = -38 + i * 4.6; x.beginPath(); x.moveTo(hx, 90); x.quadraticCurveTo(hx + 2, 100, hx - 1, 106 + r() * 8); x.stroke(); }
  // the chains wound round him, and the bells on them (dead, black)
  x.strokeStyle = PAL.iron; x.lineWidth = 2; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-36, -10 + i * 22); x.quadraticCurveTo(-6, 4 + i * 22, 24, -4 + i * 20); x.stroke(); }
  x.strokeStyle = PAL.ironL; x.lineWidth = .6; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-36, -11 + i * 22); x.quadraticCurveTo(-6, 3 + i * 22, 24, -5 + i * 20); x.stroke(); }
  x.fillStyle = '#1a1814'; for (let i = 0; i < 5; i++) { ell(x, -24 + i * 11, 6 + (i & 1) * 18, 3, 3); x.fill(); }
  // the birch switch in the far hand, bound with twine, splayed
  x.strokeStyle = '#3a2a1a'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-34, 20); x.quadraticCurveTo(-44 - i, -6 - i * 3, -50 - i * 2, -30 - i * 4); x.stroke(); }
  x.strokeStyle = '#5a4630'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-36, 16); x.lineTo(-33, 26); x.stroke();
  // the near arm, long, reaching forward to the chain: the hand a black claw
  x.strokeStyle = fur; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(10, -30); x.quadraticCurveTo(40, -18, 50, 10); x.stroke();
  x.strokeStyle = furL; x.lineWidth = 1; strands(x, r, 14, -30, 50, 10, 60, furL, 5, Math.PI / 2, .6, .8);
  x.strokeStyle = '#151010'; x.lineWidth = 1.6; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(50, 10); x.quadraticCurveTo(56 + i * 1.5, 12 + i * 2, 54 + i * 2, 18 + i * 2); x.stroke(); }
  // the head: a goat's long skull gone black, set low and forward, the horns curling back over the shoulders
  x.fillStyle = fur; x.beginPath(); x.moveTo(-6, -50); x.quadraticCurveTo(14, -62, 28, -46); x.quadraticCurveTo(36, -36, 30, -30); x.quadraticCurveTo(14, -32, -2, -38); x.fill();
  x.fillStyle = '#16120f'; x.beginPath(); x.moveTo(8, -52); x.quadraticCurveTo(24, -54, 32, -40); x.quadraticCurveTo(24, -42, 10, -44); x.fill();
  for (const [hx, sc, col] of [[2, 1, '#2e2820'], [-6, .85, '#1a1612']]) { // the horns, ridged
    x.strokeStyle = col; x.lineWidth = 6 * sc; x.beginPath(); x.moveTo(hx, -56); x.bezierCurveTo(hx - 10, -84 * sc, hx - 40, -84 * sc, hx - 36, -56 * sc); x.quadraticCurveTo(hx - 34, -44 * sc, hx - 24, -48 * sc); x.stroke();
    x.strokeStyle = 'rgba(120,100,80,.35)'; x.lineWidth = .7; for (let i = 0; i < 10; i++) { const u = i / 10; x.beginPath(); x.arc(hx - 18 * u, -64 - 12 * Math.sin(u * 3) * sc, 3 * sc, 0, Math.PI); x.stroke(); }
  }
  // the eyes: two small coals far back in it, the one colour
  x.fillStyle = '#ff5a20'; ell(x, 18, -48, 1.6, 1); x.fill(); ell(x, 10, -47, 1.2, .8); x.fill();
  // the tongue: long and red, hanging out past the jaw to the chest
  x.fillStyle = PAL.bloodD; x.beginPath(); x.moveTo(26, -34); x.quadraticCurveTo(34, -18, 30, 2); x.quadraticCurveTo(28, 10, 25, 4); x.quadraticCurveTo(26, -14, 22, -32); x.fill();
  x.fillStyle = PAL.bloodL; x.beginPath(); x.moveTo(25, -32); x.quadraticCurveTo(31, -18, 28, 0); x.quadraticCurveTo(27, -16, 24, -30); x.fill();
  drip(x, 27, 4, 10, PAL.bloodD, 1.2);
  // the teeth at the jaw
  x.fillStyle = PAL.tooth; for (let i = 0; i < 4; i++) x.fillRect(22 + i * 2.6, -33 + i * .6, 1.2, 2.4);
  return rimLit(c);
}
/** a cold rim of light round a baked silhouette (outside its edge: upper left from the sky, a warmer one on the right
 *  from the glow behind him), so a near-black figure still reads on black at phone size */
function rimLit(c) {
  const w = c.width, h = c.height, m = layer(w, h), o = layer(w, h), out = layer(w, h);
  m.x.drawImage(c, 0, 0); m.x.globalCompositeOperation = 'source-in';
  for (const [dx, dy, col, a] of [[-3, -3, '#9fc4e8', .85], [3, -1, '#c8603a', .5]]) {
    m.x.fillStyle = col; m.x.fillRect(0, 0, w, h);
    o.x.globalAlpha = a; o.x.drawImage(m.c, dx, dy);
  }
  o.x.globalAlpha = 1; o.x.globalCompositeOperation = 'destination-out'; o.x.drawImage(c, 0, 0);
  out.x.drawImage(c, 0, 0); out.x.drawImage(o.c, 0, 0);
  return out.c;
}
function bakeSack() {
  const { c, x } = layer(40 * S, 36 * S), r = seeded(91);
  x.scale(S, S); x.translate(20, 20);
  x.fillStyle = PAL.sackD; x.beginPath(); x.moveTo(-14, -6); x.quadraticCurveTo(-18, 14, 0, 15); x.quadraticCurveTo(18, 14, 15, -4); x.quadraticCurveTo(8, -12, 3, -13); x.lineTo(-3, -13); x.quadraticCurveTo(-10, -12, -14, -6); x.fill();
  x.save(); x.clip(); x.fillStyle = PAL.sack; x.fillRect(-20, -16, 40, 34); blotch(x, r, -20, -16, 20, 18, 20, PAL.sackD, 1, 4, .6); blotch(x, r, -20, 0, 20, 18, 8, PAL.bloodD, 1.5, 4, .7);
  x.strokeStyle = 'rgba(30,22,14,.5)'; x.lineWidth = .4; for (let i = -16; i < 18; i += 1.8) { x.beginPath(); x.moveTo(-20, i); x.lineTo(20, i + 4); x.stroke(); }
  ell(x, 0, 2, 16, 14); shade(x, 0, 2, 16, 14, .12, .7); x.restore();
  // the neck, cinched, the rope round it
  x.fillStyle = PAL.sackD; x.beginPath(); x.moveTo(-4, -13); x.lineTo(-6, -18); x.lineTo(6, -18); x.lineTo(4, -13); x.fill();
  x.strokeStyle = '#1b140c'; x.lineWidth = 2; x.beginPath(); x.moveTo(-5, -14); x.lineTo(5, -14); x.stroke();
  return rimLit(c);
}
function bakeCoal() {
  const { c, x } = layer(18 * S, 16 * S), r = seeded(92);
  x.scale(S, S); x.translate(9, 8);
  const lump = () => { x.beginPath(); x.moveTo(-7, -2); x.lineTo(-3, -6); x.lineTo(3, -5.5); x.lineTo(7, -1); x.lineTo(5, 5); x.lineTo(-1, 6); x.lineTo(-6, 3.5); x.closePath(); };
  lump(); x.strokeStyle = '#7a7e88'; x.lineWidth = 1.4; x.stroke(); // the rim, catching the light: black on black would vanish
  lump(); x.fillStyle = '#0c0c0e'; x.fill();
  x.fillStyle = '#34363c'; x.beginPath(); x.moveTo(-6, -2); x.lineTo(-3, -5); x.lineTo(2, -4.6); x.lineTo(0, -1); x.closePath(); x.fill(); // a facet
  speck(x, r, -6, -5, 6, 5, 18, '#4a4d55');
  // the ember in its cracks
  x.strokeStyle = '#ff7a24'; x.lineWidth = .8; x.beginPath(); x.moveTo(-4, 1); x.lineTo(-1, 0); x.lineTo(1, 3); x.moveTo(-1, 0); x.lineTo(2, -2); x.lineTo(5, -1); x.stroke();
  x.strokeStyle = '#ffd080'; x.lineWidth = .3; x.beginPath(); x.moveTo(-1, 0); x.lineTo(1, 3); x.stroke();
  return c;
}

const KS = .95; // his draw scale: about 160 px tall, so all of him fits on a phone's 254 px playfield
/** Krampus and the sack, while the ship is dead (hud.ts drawWorld, after the shots) */
export function drawKrampus() {
  const G = $.G, P = $.P;
  if (!G || !G.kr || !P || P.alive || !(G.deadT > 0)) return;
  if (!K) { K = bakeKrampus(); SACK = bakeSack(); }
  // the sack drops where the ship died, pulled in off the walls so he has room to stand behind it on screen
  const f = DEAD - G.deadT, kx = Math.max(120, Math.min(W - 60, G.kr.x)), ky = Math.max(60, Math.min(PH - 40, G.kr.y));
  // the haul: he walks it off to the left, a heave every 18 f, the sack swinging from his claw
  const pullF = Math.max(0, f - 62), pulls = pullF / 18, pk = Math.floor(pulls), jerk = Math.min(1, (pulls - pk) * 2.5);
  const off = Math.min(1, (pk + jerk * jerk) / 4.6) ** 1.3, gone = kx + 170;
  const sx = kx - gone * off, sy = f < 14 ? ky - 60 * (1 - f / 14) ** 2 : ky + Math.sin(f * .9) * (f < 56 ? 2.4 : 1);
  const thrash = f > 10 && f < 60 ? Math.sin(f * 1.7) * 1.6 : f >= 60 ? Math.sin(f * .35) * 2.4 : 0;
  // the dark closes in round the take: a slow vignette, no flash (SET.flashes-safe), his moment on any background
  const a = f < 16 ? 0 : f < 44 ? (f - 16) / 28 : 1, fade = Math.min(1, G.deadT / 24);
  const vg = a * fade;
  if (vg > 0) { ctx.globalAlpha = .5 * vg; ctx.drawImage(vign(), 0, 0, W, PH); ctx.globalAlpha = 1; }
  // the smear it leaves
  if (f > 64) { ctx.strokeStyle = 'rgba(90,6,10,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx, ky + 12); ctx.lineTo(sx + 6, sy + 12); ctx.stroke(); }
  // Krampus: he comes up out of the dark behind the sack, takes it by the neck, and goes. His claw is at (52, 12) in
  // the bake, so the body stands up and to the left of the sack's neck, clamped so the head stays on screen
  const kxL = sx - 52 * KS, kyL = Math.max(78, Math.min(PH - 30, sy - 30)) + (1 - a) * 22;
  if (a > 0) {
    ctx.globalCompositeOperation = 'lighter';
    glow(kxL - 4, kyL - 20, 95, '70,95,135', .42 * a * fade); // the cold behind him
    ctx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalAlpha = a * fade; ctx.translate(kxL + thrash * .3, kyL); ctx.scale(KS / S, KS / S); ctx.drawImage(K, -50 * S, -70 * S); ctx.restore();
    ctx.globalCompositeOperation = 'lighter'; // the eyes: two coals that burn brighter as he takes it
    glow(kxL + 18 * KS, kyL - 48 * KS, 7, '255,90,30', .7 * a * fade); glow(kxL + 10 * KS, kyL - 47 * KS, 5, '255,90,30', .5 * a * fade);
    ctx.globalCompositeOperation = 'source-over';
    light(kxL, kyL - 30, 70, .7 * a);
  }
  // the chain from his claw to the sack's neck, slack until he has it
  if (f > 30) drawChain(ctx, kxL + 52 * KS, kyL + 12 * KS, sx + thrash, sy - 17, 1.6);
  // the sack, the ship in it kicking
  ctx.save(); ctx.translate(sx + thrash, sy); ctx.rotate(thrash * .05 - off * .25); ctx.scale(1.15 / S, 1.15 / S);
  if (f < 14) { const k = f / 14; ctx.scale(1, .4 + .6 * k); }
  ctx.drawImage(SACK, -20 * S, -20 * S); ctx.restore();
  light(sx, sy, 34, .8);
}
let VG = null;
/** the take's vignette: clear round the middle, dark at the edges (baked once) */
function vign() {
  if (VG) return VG;
  const L = layer(W / 2, PH / 2), g = L.x.createRadialGradient(W / 4, PH / 4, PH * .08, W / 4, PH / 4, W * .32);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  L.x.fillStyle = g; L.x.fillRect(0, 0, W / 2, PH / 2);
  return (VG = L.c);
}

/** the coal on the ship's nose (hud.ts, after drawShip). Ages run on the sim clock (G.t), so nothing here counts down */
export function drawCoal() {
  const P = $.P, G = $.G;
  if (!P || !P.alive || !G) return;
  const offAge = G.t - (P.coalOffT ?? -99);
  if (!(P.coal > 0)) {
    if (offAge >= 0 && offAge < 24) { // it just came off: the last of it tumbling away, two chunks and the ember dying
      const k = offAge / 24;
      if (!COALC) COALC = bakeCoal();
      ctx.save(); ctx.translate(P.x + 12 + k * 26, P.y - 2 + k * k * 40); ctx.rotate(k * 5); ctx.globalAlpha = 1 - k * .6; ctx.scale(.7 / S, .7 / S); ctx.drawImage(COALC, -9 * S, -8 * S); ctx.restore();
      ctx.fillStyle = '#0a0a0b'; ctx.fillRect(P.x + 8 + k * 14, P.y + 1 + k * k * 26, 3, 3);
      ctx.globalAlpha = 1;
    }
    return;
  }
  if (!COALC) COALC = bakeCoal();
  const fr = P.coal / (P.coalMax || 32), hitAge = G.t - (P.coalHitT ?? -99), hit = hitAge >= 0 && hitAge < 6;
  const k = 1.05 + .65 * fr; // about 24 px across when it goes on, shrinking as it is shot down
  const x = P.x + 12 + (hit ? -1 : 0), y = P.y - 1;
  // the ember first, under it: it lights the lump from inside and keeps it off a black sky
  ctx.globalCompositeOperation = 'lighter';
  glow(x + 1, y + 1, 9 + (hit ? 4 : 0), '255,96,30', (hit ? .75 : .45) + .1 * Math.sin($.T * .2));
  ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(x, y); ctx.scale(k / S, k / S); ctx.drawImage(COALC, -9 * S, -8 * S); ctx.restore();
  light(x, y, 30, .9);
  if (hit) { const q = 6 - hitAge; ctx.fillStyle = '#2a2b30'; ctx.fillRect(x + 6 + q * 2, y - 3 - q, 2, 2); ctx.fillRect(x + 5 + q * 1.5, y + 3 + q * .8, 1, 1); ctx.fillStyle = '#ff8a3a'; ctx.fillRect(x + 7 + q * 2.4, y - q * .6, 1, 1); }
  // what is left of it: a short ember bar under the ship (the ward's bar sits at +11), so "shoot it off" has a count
  ctx.fillStyle = '#14191f'; ctx.fillRect(P.x - 8, P.y + 14, 16, 2);
  ctx.fillStyle = '#ff7a24'; ctx.fillRect(P.x - 8, P.y + 14, 16 * fr, 2);
}
