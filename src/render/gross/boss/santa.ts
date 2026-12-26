// @ts-nocheck
// SAINT NICK, EXHUMED: the art (HOLIDAY GRODIUS; sim enemies/boss/santa.ts, geometry enemies/boss/_xmas.ts SN).
// A corpse, not a costume. The suit was red once and is wet felt now, moth-eaten to grey-green skin; the fur trim is
// yellowed and clotted; the beard is matted dark at the mouth; one eye has gone milky and the other is a hole with a
// pinpoint in it. He sits in the sleigh that brought him, its gilt corroded, its runners rimed; the harness is cut and
// trails off the front. The sack on his back is full and something in it presses out.
// The look is Matt's pick (2026-12-26, "Rotting"): six photograph cut-outs in src/sprites/xmas/ (santa-*, sleigh*; sources
// in CREDITS.md), all on one 160x130 canvas at game px, plus santa-split, the belly burst out through the sleigh's side.
// drawArt() poses those. The painted corpse below is what shows until they have loaded, or if one fails to.
// It is baked once into layers at 2x (render/xmas/paint.ts, seeded: the same corpse every time), posed per frame: the head
// lolls, the jaw drops on THE LAUGH and THE COAL, the belly heaves, the sack bulges, and from the split on the belly is
// open. Tells are in under(): the coal's aim line (dashed, then solid when it locks), the run's hatched lane.
// Render only: e.t / $.T for motion, no RNG at draw, no allocation per frame.
import { $ } from '../../../state';
import { PH, W, ctx } from '../../../core';
import { glow, light } from '../../util';
import { hatch } from '../../colmark';
import { SN } from '../../../enemies/boss/_xmas';
import { spr, sprReady } from '../../../sprites';
import { drawSantaKit } from '../../xmas/santakit';
import { PAL, blotch, drip, ell, layer, seeded, shade, speck, strands } from '../../xmas/paint';

const S = 2; // layer px per game px
let L = null; // the baked layers
const HX = SN.head[0], HY = SN.head[1];

function bakeHead(open) {
  const { c, x } = layer(44 * S, 54 * S), r = seeded(open ? 31 : 30);
  x.scale(S, S); x.translate(22, 24); // head centre
  // the hat: slumped to the right, its tip hanging behind, the bobble clotted
  x.fillStyle = PAL.feltD; x.beginPath(); x.moveTo(-13, -6); x.quadraticCurveTo(-6, -22, 8, -20); x.quadraticCurveTo(19, -17, 20, -2); x.lineTo(16, 4); x.quadraticCurveTo(12, -10, 2, -10); x.closePath(); x.fill();
  x.fillStyle = PAL.felt; x.beginPath(); x.moveTo(-12, -7); x.quadraticCurveTo(-5, -20, 7, -18); x.quadraticCurveTo(14, -16, 17, -5); x.quadraticCurveTo(8, -12, -12, -7); x.fill();
  x.save(); x.beginPath(); x.moveTo(-13, -6); x.quadraticCurveTo(-6, -22, 8, -20); x.quadraticCurveTo(19, -17, 20, -2); x.lineTo(-13, -6); x.clip(); blotch(x, r, -14, -22, 20, -2, 14, PAL.feltL, .6, 2.2, .5); blotch(x, r, -14, -22, 20, -2, 6, PAL.bloodD, .5, 2, .6); x.restore();
  x.fillStyle = PAL.furD; ell(x, 18, 4, 4, 3.6); x.fill(); x.fillStyle = PAL.fur; ell(x, 17.4, 3.2, 3, 2.6); x.fill(); speck(x, r, 14, 1, 21, 7, 8, PAL.furDD);
  // the face: grey-green, bruised round the sockets, sunken at the cheek
  ell(x, 0, 0, 11.5, 12.5); x.fillStyle = PAL.rot; x.fill();
  x.save(); ell(x, 0, 0, 11.5, 12.5); x.clip();
  blotch(x, r, -12, -12, 12, 12, 26, PAL.rotD, .8, 3, .55); blotch(x, r, -12, -12, 12, 12, 10, PAL.rotL, .6, 2, .45); blotch(x, r, -12, -4, 12, 6, 6, PAL.bruise, 1, 3, .6);
  ell(x, 0, 0, 11.5, 12.5); shade(x, 0, 0, 11.5, 12.5, .18, .7); x.restore();
  // the fur brim over the brow
  x.fillStyle = PAL.furD; x.beginPath(); x.moveTo(-14, -5); x.quadraticCurveTo(0, -11, 15, -6); x.lineTo(15, -2); x.quadraticCurveTo(0, -7, -14, -1); x.fill();
  strands(x, r, -14, -8, 15, -2, 40, PAL.fur, 2.4, Math.PI / 2, 1.4, .7); strands(x, r, -14, -7, 15, -2, 14, PAL.furDD, 2, Math.PI / 2, 1, .6);
  // the sockets: the near eye milky, the far one a hole with a pinpoint
  x.fillStyle = PAL.bruiseD; ell(x, -5, 1, 3.4, 2.8); x.fill(); ell(x, 4, 1, 3, 2.6); x.fill();
  x.fillStyle = '#b9c0b0'; ell(x, -5.3, 1.4, 2.3, 1.8); x.fill(); x.fillStyle = '#e4e6da'; ell(x, -5.8, 1, 1, .8); x.fill();
  x.fillStyle = '#0a0606'; ell(x, 4, 1.4, 1.8, 1.6); x.fill(); x.fillStyle = '#d02a20'; x.fillRect(3.6, 1, .9, .9);
  // the nose: swollen, purple going black
  x.fillStyle = PAL.bruiseD; ell(x, -1.5, 5.5, 3.4, 2.9); x.fill(); x.fillStyle = '#6e3a4a'; ell(x, -2, 5, 2.6, 2.1); x.fill(); x.fillStyle = 'rgba(255,220,220,.25)'; ell(x, -3, 4.2, .9, .6); x.fill();
  // the beard: a heavy matted mass from the cheeks down over the chest, stained dark at the mouth
  const by = open ? 3.5 : 0; // the jaw's drop pulls the lower beard down
  x.fillStyle = PAL.furDD; x.beginPath(); x.moveTo(-12, 2); x.quadraticCurveTo(-15, 18 + by, -6, 28 + by); x.quadraticCurveTo(0, 32 + by, 8, 27 + by); x.quadraticCurveTo(15, 16 + by, 12, 2); x.quadraticCurveTo(0, 10, -12, 2); x.fill();
  x.save(); x.clip();
  x.fillStyle = PAL.furD; x.fillRect(-16, 0, 32, 34);
  strands(x, r, -14, 2, 14, 30 + by, 160, PAL.fur, 5, Math.PI / 2 + .1, .7, .8);
  strands(x, r, -14, 4, 14, 30 + by, 50, PAL.furDD, 5, Math.PI / 2, .6, .9);
  blotch(x, r, -6, 8, 6, 22 + by, 9, PAL.bloodD, 1, 3.5, .8); blotch(x, r, -4, 8, 4, 16, 5, PAL.clot, 1, 2.2, .8);
  x.restore();
  // the mustache over the mouth
  x.fillStyle = PAL.furD; x.beginPath(); x.moveTo(-9, 8); x.quadraticCurveTo(-2, 5, 0, 8); x.quadraticCurveTo(3, 5, 9, 8); x.quadraticCurveTo(3, 11, 0, 9.5); x.quadraticCurveTo(-3, 11, -9, 8); x.fill();
  strands(x, r, -8, 7, 8, 9, 22, PAL.fur, 3, Math.PI / 2 + .3, 1.2, .6);
  // the mouth: shut, or dropped open on rot-yellow teeth and a black throat
  if (open) {
    x.fillStyle = '#0b0405'; ell(x, 0, 13, 4.2, 4.6); x.fill();
    x.fillStyle = PAL.tooth; for (let i = -3; i <= 3; i += 1.5) if (r() < .7) x.fillRect(i - .5, 9.2, 1, 1.6 + r());
    x.fillStyle = PAL.bloodL; ell(x, .6, 16, 2, 1.2); x.fill();
  } else { x.fillStyle = '#140708'; x.fillRect(-3, 11, 6, 1.2); }
  for (let i = 0; i < 3; i++) drip(x, -4 + i * 3.5 + r(), 14 + by, 3 + r() * 5, PAL.bloodD, 1);
  return c;
}

function bakeTorso(split) {
  const { c, x } = layer(80 * S, 74 * S), r = seeded(split ? 41 : 40);
  x.scale(S, S); x.translate(40, 36); // belly centre (SN.belly is +2, +2 from e)
  // the near arm (the ship side), hanging over the sleigh's rim, the mitten sodden
  x.fillStyle = PAL.feltD; x.beginPath(); x.moveTo(-22, -16); x.quadraticCurveTo(-36, -2, -33, 16); x.lineTo(-25, 18); x.quadraticCurveTo(-26, 2, -16, -8); x.fill();
  x.fillStyle = PAL.furD; ell(x, -29, 18, 5.5, 3); x.fill(); strands(x, r, -34, 16, -24, 20, 20, PAL.fur, 2, Math.PI / 2, 1, .6);
  x.fillStyle = '#1b1210'; ell(x, -29, 23, 4.6, 4); x.fill(); drip(x, -29, 26, 6, PAL.bloodD, 1.2);
  // the belly: bloated tight against the felt
  ell(x, 0, 0, 27, 25); x.fillStyle = PAL.felt; x.fill();
  x.save(); ell(x, 0, 0, 27, 25); x.clip();
  blotch(x, r, -27, -25, 27, 25, 40, PAL.feltD, 1, 4, .55); blotch(x, r, -27, -25, 27, 25, 18, PAL.feltL, 1, 3, .35);
  // moth holes, skin showing through
  for (let i = 0; i < 9; i++) { const hx = -20 + r() * 40, hy = -18 + r() * 34, hr = .8 + r() * 2.4; x.fillStyle = PAL.rotD; ell(x, hx, hy, hr + .6, hr * .8 + .6); x.fill(); x.fillStyle = PAL.rot; ell(x, hx, hy, hr, hr * .8); x.fill(); }
  blotch(x, r, -27, 0, 27, 25, 10, PAL.bloodD, 2, 5, .55); // it has been sitting in what came out of him
  ell(x, 0, 0, 27, 25); shade(x, 0, 0, 27, 25, .2, .65);
  // the belt and its tarnished buckle
  x.fillStyle = '#100c0b'; x.fillRect(-28, 6, 56, 7); x.fillStyle = '#2a211c'; x.fillRect(-28, 6, 56, 1.4);
  x.fillStyle = PAL.giltD; x.fillRect(-6, 4.5, 12, 10); x.fillStyle = PAL.gilt; x.fillRect(-5, 5.5, 10, 8); x.fillStyle = '#100c0b'; x.fillRect(-3, 7.5, 6, 4);
  speck(x, r, -6, 4, 6, 14, 10, '#3f5a3a');
  x.restore();
  // the fur placket down the front
  x.fillStyle = PAL.furD; x.beginPath(); x.moveTo(-4, -25); x.lineTo(4, -25); x.lineTo(5, 4); x.lineTo(-5, 4); x.fill();
  x.fillStyle = PAL.furD; x.fillRect(-5, 13, 10, 12);
  strands(x, r, -5, -25, 5, 4, 70, PAL.fur, 2.2, Math.PI / 2, 2, .6); strands(x, r, -5, 13, 5, 25, 30, PAL.fur, 2.2, Math.PI / 2, 2, .6);
  blotch(x, r, -5, -25, 5, 25, 8, PAL.furDD, .8, 2, .7);
  if (split) {
    // the split: the seam opened from sternum to belt, the meat and coils behind it, wet at the lips
    x.fillStyle = PAL.clot; x.beginPath(); x.moveTo(0, -22); x.quadraticCurveTo(-12, -4, -7, 20); x.quadraticCurveTo(0, 25, 7, 20); x.quadraticCurveTo(12, -4, 0, -22); x.fill();
    x.save(); x.clip();
    x.fillStyle = PAL.bloodD; x.fillRect(-14, -24, 28, 50);
    for (let i = 0; i < 7; i++) { x.fillStyle = i & 1 ? '#7a2a2a' : '#5a1a1e'; ell(x, -4 + r() * 8, -16 + i * 5.5, 6 + r() * 2, 2.6, r() * .6 - .3); x.fill(); x.fillStyle = 'rgba(255,200,190,.18)'; ell(x, -5 + r() * 8, -17 + i * 5.5, 3, .8); x.fill(); }
    x.strokeStyle = PAL.bone; x.lineWidth = 1.2; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-8, -18 + i * 5); x.quadraticCurveTo(0, -21 + i * 5, 8, -18 + i * 5); x.stroke(); } // the ribs, cracked through
    x.restore();
    x.strokeStyle = PAL.bloodL; x.lineWidth = .9; x.beginPath(); x.moveTo(0, -22); x.quadraticCurveTo(-12, -4, -7, 20); x.moveTo(0, -22); x.quadraticCurveTo(12, -4, 7, 20); x.stroke();
    for (let i = 0; i < 4; i++) drip(x, -6 + i * 4, 18 + r() * 3, 4 + r() * 8, PAL.blood, 1.3);
  }
  return c;
}

function bakeBack() {
  const { c, x } = layer(140 * S, 110 * S), r = seeded(50);
  x.scale(S, S); x.translate(70, 62); // e
  // the sack: over the far shoulder, burlap gone black with damp, tied off, lumps pressing out
  x.fillStyle = PAL.sackD; x.beginPath(); x.moveTo(10, -40); x.quadraticCurveTo(26, -70, 52, -52); x.quadraticCurveTo(70, -30, 58, -4); x.quadraticCurveTo(40, 12, 18, -2); x.closePath(); x.fill();
  x.save(); x.clip();
  x.fillStyle = PAL.sack; x.fillRect(8, -72, 64, 84);
  blotch(x, r, 8, -72, 72, 12, 40, PAL.sackD, 2, 7, .6); blotch(x, r, 8, -72, 72, 12, 14, PAL.sackL, 1.5, 4, .4);
  x.strokeStyle = 'rgba(30,22,14,.5)'; x.lineWidth = .5; for (let i = -70; i < 12; i += 2.2) { x.beginPath(); x.moveTo(8, i); x.lineTo(72, i + 6); x.stroke(); } // the weave
  blotch(x, r, 20, -20, 66, 10, 8, PAL.bloodD, 2, 6, .6); // seeping at the bottom
  ell(x, 38, -30, 30, 32); shade(x, 38, -30, 30, 32, .15, .7);
  x.restore();
  for (let i = 0; i < 5; i++) drip(x, 26 + i * 7 + r() * 3, 2 + r() * 3, 4 + r() * 9, PAL.bloodD, 1.3);
  x.strokeStyle = PAL.furDD; x.lineWidth = 2.2; x.beginPath(); x.moveTo(12, -42); x.quadraticCurveTo(2, -30, -2, -16); x.stroke(); // the sack's rope over his shoulder
  // the sleigh's back: the high curled seat-back behind him, corroded gilt scroll
  x.fillStyle = PAL.woodD; x.beginPath(); x.moveTo(16, 18); x.quadraticCurveTo(30, -8, 44, -6); x.quadraticCurveTo(56, -4, 52, 10); x.lineTo(48, 24); x.closePath(); x.fill();
  x.strokeStyle = PAL.giltD; x.lineWidth = 1.6; x.beginPath(); x.moveTo(20, 16); x.quadraticCurveTo(32, -4, 44, -3); x.quadraticCurveTo(52, -2, 49, 6); x.stroke();
  return c;
}

function bakeSleigh() {
  const { c, x } = layer(150 * S, 50 * S), r = seeded(60);
  x.scale(S, S); x.translate(75, 4); // e.y + 18 is this layer's y 4 + 18
  // the body of the sleigh, its front curled up like a scroll toward the ship; slats cracked, gilt gone green
  x.fillStyle = PAL.woodD; x.beginPath(); x.moveTo(-58, -6); x.quadraticCurveTo(-70, -20, -60, -28); x.quadraticCurveTo(-50, -32, -48, -20); x.lineTo(-44, 8); x.lineTo(54, 8); x.quadraticCurveTo(62, -6, 58, -16); x.lineTo(48, -10); x.lineTo(-40, -10); x.closePath(); x.fill();
  x.save(); x.clip();
  x.fillStyle = PAL.wood; x.fillRect(-72, -34, 140, 44);
  for (let i = -10; i < 8; i += 3.4) { x.fillStyle = r() < .5 ? PAL.woodL : PAL.woodD; x.fillRect(-72, i, 140, .7); }
  blotch(x, r, -72, -34, 68, 10, 30, PAL.woodD, 1.5, 5, .6); blotch(x, r, -72, -34, 68, 10, 10, PAL.feltD, 2, 5, .4);
  x.restore();
  x.strokeStyle = PAL.giltD; x.lineWidth = 2; x.beginPath(); x.moveTo(-44, -4); x.lineTo(50, -4); x.stroke();
  x.strokeStyle = PAL.gilt; x.lineWidth = .9; x.beginPath(); x.moveTo(-44, -4.5); x.lineTo(50, -4.5); x.moveTo(-56, -10); x.quadraticCurveTo(-64, -22, -58, -26); x.quadraticCurveTo(-52, -27, -54, -21); x.stroke();
  speck(x, r, -44, -6, 50, -2, 26, '#3f5a3a'); // verdigris
  // a crack through the side, a board gone
  x.fillStyle = '#080404'; x.beginPath(); x.moveTo(6, -10); x.lineTo(12, -1); x.lineTo(9, 8); x.lineTo(16, 8); x.lineTo(18, -2); x.lineTo(14, -10); x.fill();
  // the runners: iron, rimed, curling up at the front
  x.strokeStyle = PAL.iron; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-50, 16); x.lineTo(50, 16); x.quadraticCurveTo(62, 16, 60, 8); x.moveTo(-50, 16); x.quadraticCurveTo(-66, 16, -66, 4); x.quadraticCurveTo(-66, -4, -60, -2); x.stroke();
  x.strokeStyle = PAL.ironL; x.lineWidth = .8; x.beginPath(); x.moveTo(-48, 15); x.lineTo(48, 15); x.stroke();
  for (const sx of [-30, 0, 30]) { x.strokeStyle = PAL.iron; x.lineWidth = 1.6; x.beginPath(); x.moveTo(sx, 8); x.lineTo(sx + 3, 16); x.stroke(); }
  x.fillStyle = PAL.frost; speck(x, r, -66, 13, 60, 18, 40, PAL.frost); for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(207,228,240,.8)'; x.fillRect(-48 + i * 11 + r() * 4, 17, .8, 2 + r() * 3); } // icicles
  // the cut harness trailing off the front
  x.strokeStyle = '#1a1410'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-60, -4); x.quadraticCurveTo(-68, 6, -74, 4); x.moveTo(-58, 2); x.quadraticCurveTo(-66, 14, -73, 12); x.stroke();
  x.fillStyle = PAL.gilt; for (const [bx, by] of [[-66, 6.5], [-70, 5], [-64, 11], [-69, 12]]) { ell(x, bx, by, 1.2, 1.2); x.fill(); } // its bells, the only bright thing left
  return c;
}

function build() {
  if (L) return;
  L = { back: bakeBack(), torso: bakeTorso(false), torso2: bakeTorso(true), head: bakeHead(false), head2: bakeHead(true), sleigh: bakeSleigh() };
}
/** one baked layer, its origin (ox, oy) in layer px, at (x, y) game px */
function put(c, cv, x, y, ox, oy, sx = 1, sy = 1, rot = 0) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx / S, sy / S); c.drawImage(cv, -ox, -oy); c.restore();
}

const ART = ['sleigh-back', 'santa-sack', 'santa-body', 'santa-jaw', 'santa-head', 'sleigh', 'santa-split'].map((k) => 'xmas/' + k);
const artReady = () => ART.every(sprReady);
/** where the sim's e.(x, y) falls on the art's canvas: puts the face (74, 34) in the head's hit circle and the lap in the belly's */
const AX = 74 - HX * SN.z, AY = 34 - HY * SN.z;
/** one layer, turned by rot about the canvas point (px, py), moved by (dx, dy), stretched by s from that point */
function lay(c, k, px = 0, py = 0, rot = 0, dx = 0, dy = 0, s = 1) {
  c.save(); c.translate(px - AX + dx, py - AY + dy); if (rot) c.rotate(rot); if (s !== 1) c.scale(s, s);
  spr(c, k, 0, -px, -py, { ax: 0, ay: 0 }); c.restore();
}
function drawArt(c, e) {
  const t = e.t2 || 0, w = e.wt || 0, st = e.st, dying = st === 'dying', dk = dying ? Math.min(1, w / SN.dieF) : 0;
  const laughT = st === 'laugh' ? Math.min(1, w / SN.laughT) : 0, coalT = st === 'coal' ? Math.min(1, w / SN.coalT) : 0;
  const sackB = st === 'gift' || st === 'orn' ? Math.min(1, w / SN.giftT) : e.arm || 0;
  const open = Math.min(1, Math.max(laughT, coalT, (e.heave || 0) * 1.4, st === 'charge' ? 1 : 0, dying ? .5 + .5 * Math.sin(t * .4) : 0));
  const jaw = Math.round(6 * open), heave = 1 + .03 * laughT + .05 * (e.heave || 0) + .008 * Math.sin(t * .05);
  // the head: it lolls on its neck (80, 58), goes back to laugh, and lets go at the end
  const loll = Math.sin(t * .021) * .06 + .12 * laughT + dk * dk * .9, hy = Math.round(Math.sin(t * .05) * .8 - 2 * (e.heave || 0));
  c.save();
  if (e.flash) c.filter = 'brightness(1.35) saturate(.9)'; // milder than the shared hit flash: under steady fire that one keeps him white
  c.rotate(dk * .5); c.translate(0, dk * 14);
  lay(c, ART[0]);
  lay(c, ART[1], 128, 70, sackB ? Math.sin(t * .6) * .05 * sackB : 0, 0, 0, 1 + .07 * sackB); // something in the sack pushes
  lay(c, ART[2], 62, 92, 0, 0, 0, heave);
  lay(c, ART[3], 80, 58, loll, 0, hy + jaw);
  lay(c, ART[4], 80, 58, loll, 0, hy);
  // the coal in the throat, the one warm light on him
  if (coalT > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(73 - AX, 43 - AY + jaw * .5, 5 + 9 * coalT, '255,90,30', .75 * coalT); c.restore(); }
  lay(c, ART[5]);
  if (e.ph) { // burst open from the split on, spasming on THE SPILL
    const g = st === 'spill' ? Math.min(1, w / SN.spewT) : 0, k = e.tr > 0 ? Math.min(1, (100 - e.tr) / 24) : 1;
    lay(c, ART[6], 69, 84, 0, 0, 0, k * (1 + .02 * Math.sin(t * .13) + .12 * g + (g ? .04 * Math.sin(t * .9) : 0)));
  }
  c.restore();
}

function draw(c, e) {
  if (artReady()) return drawArt(c, e);
  build();
  const t = e.t2 || 0, Z = SN.z, dying = e.st === 'dying', dk = dying ? Math.min(1, e.wt / SN.dieF) : 0;
  const st = e.st, w = e.wt || 0;
  // the pose: what the tell needs to show
  const laughT = st === 'laugh' ? Math.min(1, w / SN.laughT) : 0, coalT = st === 'coal' ? Math.min(1, w / SN.coalT) : 0;
  const jaw = Math.max(laughT, coalT, e.heave || 0, dying ? .8 : 0) > .45;
  const heave = 1 + .06 * laughT + .07 * (e.heave || 0) + .015 * Math.sin(t * .05);
  const sackB = st === 'gift' ? Math.min(1, w / SN.giftT) : e.arm || 0;
  const roll = dying ? dk * .5 : 0;
  c.save();
  c.scale(SN.z, SN.z); // art px -> game px (the sim scales its geometry the same: _xmas.ts SN.z)
  c.rotate(roll); c.translate(0, dk * 10);
  put(c, L.back, 0, 0, 70 * S, 62 * S);
  if (sackB > 0) { // something inside pushes out, harder as the tell runs out
    c.fillStyle = PAL.sackD; ell(c, 40 + Math.sin(t * .6) * 2, -34 + Math.cos(t * .4) * 3, 6 + 6 * sackB, 5 + 5 * sackB); c.fill();
    c.fillStyle = 'rgba(120,100,70,.5)'; ell(c, 38 + Math.sin(t * .6) * 2, -36 + Math.cos(t * .4) * 3, 3 + 4 * sackB, 2 + 3 * sackB); c.fill();
  }
  put(c, e.ph ? L.torso2 : L.torso, SN.belly[0], SN.belly[1], 40 * S, 36 * S, heave, heave);
  // the wound gapes on THE SPILL
  if (e.ph && (st === 'spill')) { const g = Math.min(1, w / SN.spewT); c.fillStyle = `rgba(20,2,3,${.5 * g})`; ell(c, 2, 0, 4 + 4 * g, 16); c.fill(); }
  const loll = Math.sin(t * .021) * .12 + (dying ? dk * .9 : 0) - laughT * .1;
  put(c, jaw ? L.head2 : L.head, HX, HY + 6, 22 * S, 30 * S, 1, 1, loll);
  // the coal in the throat: an ember on THE COAL, the one warm light on him
  if (coalT > 0) { c.globalCompositeOperation = 'lighter'; glow(HX - 1, HY + 19, 3 + 5 * coalT, '255,90,30', .5 * coalT); c.globalCompositeOperation = 'source-over'; }
  put(c, L.sleigh, 0, 18, 75 * S, 4 * S);
  c.restore();
}

const DASH = [4, 4], SOLID = [];
/** the telegraphs: the coal's aim line the run's lane, and everything he lets loose */
function under(e) {
  drawSantaKit(e);
  const st = e.st, w = e.wt || 0;
  if (st === 'coal') {
    const Z = SN.z, k = w / SN.coalT, lock = w > SN.coalT - SN.coalLock, mx = e.x + (HX - 4) * Z, my = e.y + (HY + 9) * Z;
    const a = Math.atan2(e.ay - my, e.ax - mx);
    ctx.save(); ctx.strokeStyle = lock ? 'rgba(255,90,60,.85)' : 'rgba(255,120,80,.45)'; ctx.lineWidth = lock ? 2 : 1; ctx.setLineDash(lock ? SOLID : DASH);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(a + i * SN.coalSpread) * 520, my + Math.sin(a + i * SN.coalSpread) * 520); ctx.globalAlpha = i ? .5 + .5 * k : 1; ctx.stroke(); }
    ctx.restore();
  } else if (st === 'run') {
    const k = Math.min(1, w / SN.chargeT), lock = w > SN.chargeT - SN.chargeLock, y = e.ly, hw = SN.chargeHw;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y - hw, e.x - 56, 2 * hw); ctx.clip();
    ctx.strokeStyle = `rgba(255,90,60,${.25 + .35 * k})`; ctx.lineWidth = 1.5; hatch(0, y - hw, e.x, y + hw, 7, $.T * (lock ? 0 : .5));
    ctx.restore();
    ctx.save(); ctx.strokeStyle = lock ? '#ff6e50' : 'rgba(255,110,80,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y - hw); ctx.lineTo(e.x - 56, y - hw); ctx.moveTo(0, y + hw); ctx.lineTo(e.x - 56, y + hw); ctx.stroke(); ctx.restore();
  }
  light(e.x, e.y - 14, 95, .6);
}

export default { draw, under, warm: () => (build(), false), built: () => !!L, drop: () => { L = null; } };
