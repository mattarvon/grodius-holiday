// @ts-nocheck
// HOLIDAY GRODIUS: THE ABOMINABLE, the holiday look of THE NAIL CHOIR (sim: enemies/mid/choir.ts, unchanged).
// What is left of the thing in the Cryovault: the head and shoulders of something huge and gaunt, packed in filthy snow
// and frozen hanks of fur, one great eye still turning in its socket (the choir's eye: the same hitbox, the same weak
// point, and it watches you the same way). Its jaw hangs. The crew it took are frozen into it: an arm reaching out of the
// crown, a face under the ice at its shoulder. Its two nailbars are two more of them, stood upright in columns of ice,
// icicles jutting where the nails were (the same tips, the same sing glint, the same lane).
// Every tell is the choir's, at its places and timings: the gargle and the 'tell' trembling, the cornea flaring ice-blue
// at the fan origin (-10, 0), the under() fan lines and lanes (still drawn by gross/mid/choir.ts under()).
// Render only: bakes once from a seeded generator (paint.ts), particles on the midboss kit's own stream, no sim reads.
import { $ } from '../../../state';
import { TAU, hash } from '../../../core';
import { glowC, fxs, spray, stepParts, drawParts, strand, snd, emit, rnd, rn, GROSS } from '../../gross/midbosses';
import { breath, pour, trackDeath, twitch, woundStage } from '../../gross/baked';
import { PAL, blotch, drip, ell, layer, seeded, shade, speck, strands } from '../paint';

const S = 2; // bake px per game px
const O = 50, SZ = 100; // layer origin (game px) and size: the head spans about -46..+48 around the eye
// filthy values: old snow gone yellow-grey with grime ground in (warm against the Cryovault's blue, so it reads off
// the ice); fur dark and wet; the face grey leather
const SNOW = '#9c9682', SNOWL = '#c4bea8', SNOWD = '#6a6556', SNOWDD = '#3b3831', GRIME = '#4e4232',
  FUR = '#3a2f25', FURL = '#78684d', SKIN = '#6a747b', SKIND = '#363d43';
let BK = null; // [w] -> { back, face, jaw }

/** the mass outline: packed snow and fur, tall in the crown, heavy over the shoulder, ragged underneath */
function massPath(c) {
  c.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = i / 36 * TAU, ca = Math.cos(a), sa = Math.sin(a);
    let k = 1 + .08 * Math.sin(a * 5 + 1) + .06 * Math.sin(a * 11);
    if (sa < 0) k += .22 * Math.max(0, -sa) * (ca > -.3 ? 1 : .4); // the crown, tall
    if (ca > 0 && sa > -.2) k += .14; // the shoulder
    const x = 6 + ca * 30 * k, y = -4 + sa * 30 * k;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
}
/** the hanging, matted mass of the head and shoulders, w = wound stage */
function bakeBack(w) {
  const L = layer(SZ * S, SZ * S), c = L.x, r = seeded(7311 + w * 17);
  c.scale(S, S); c.translate(O, O);
  // the torn neck trailing behind and below it (where the choir's nerve trailed): dark meat, ragged, a knuckle of spine
  c.fillStyle = '#26070a';
  c.beginPath(); c.moveTo(14, 18); c.quadraticCurveTo(30, 22, 34, 36); c.lineTo(38, 44); c.lineTo(33, 41); c.lineTo(30, 46); c.quadraticCurveTo(24, 30, 10, 26); c.fill();
  c.fillStyle = '#4a0c10'; c.beginPath(); c.moveTo(16, 20); c.quadraticCurveTo(28, 25, 32, 38); c.lineTo(29, 39); c.quadraticCurveTo(24, 29, 13, 24); c.fill();
  c.fillStyle = '#8c8670'; ell(c, 33.4, 41.6, 2.4, 1.6, .9); c.fill(); c.fillStyle = '#5c5747'; ell(c, 33.8, 42.2, 1.2, .8, .9); c.fill();
  // the mass
  c.save(); massPath(c); c.clip();
  c.fillStyle = SNOWD; c.fillRect(-46, -50, 100, 100);
  blotch(c, r, -30, -44, 44, 34, 50, SNOW, 3, 9, .8);
  blotch(c, r, -26, -46, 30, -8, 18, SNOWL, 2, 6, .55); // packed snow catching the light on the crown
  blotch(c, r, -30, -10, 44, 40, 22, SNOWDD, 3, 8, .6);
  blotch(c, r, -30, -40, 44, 36, 16, GRIME, 2, 6, .5);
  strands(c, r, -32, -44, 44, 34, 260, FUR, 7, 1.6, .7, .8); // the fur under it, frozen in hanks, showing through everywhere
  strands(c, r, -32, -44, 44, 34, 110, FURL, 5, 1.7, .6, .6);
  blotch(c, r, -10, -10, 34, 30, 8 + w * 6, PAL.bloodD, 1.5, 5, .45 + w * .15); // old blood worked into it
  speck(c, r, -32, -44, 44, 34, 60, '#cfd9dc');
  speck(c, r, -32, -44, 44, 34, 50, '#1d1a16');
  // the crewman frozen in at the shoulder: a face pressed up under a sheet of ice, eyes and mouth wide on the scream
  c.save(); c.beginPath(); c.moveTo(13, 1); c.lineTo(22, -3); c.lineTo(33, 0); c.lineTo(35, 13); c.lineTo(30, 23); c.lineTo(16, 24); c.lineTo(12, 13); c.closePath(); c.clip();
  c.fillStyle = '#1e272e'; c.fillRect(10, -4, 27, 30);
  c.fillStyle = '#a3adb0'; ell(c, 23.4, 10.4, 6, 7.4, -.15); c.fill();          // the face, white with cold
  shade(c, 23.4, 10.4, 6, 7.4, .08, .55);
  c.fillStyle = '#111619'; ell(c, 21, 8.2, 1.7, 1.4, -.1); c.fill(); ell(c, 26, 7.8, 1.7, 1.4, -.1); c.fill(); // eyes, wide, dark
  c.fillStyle = '#d6dee0'; c.fillRect(20.6, 7.8, .7, .6); c.fillRect(25.6, 7.4, .7, .6);
  c.fillStyle = '#0a0d0f'; ell(c, 23.6, 14.2, 2, 2.9, -.1); c.fill(); // the mouth, open on the scream
  c.fillStyle = '#5c666b'; c.fillRect(22.6, 9.6, 1.4, 2.4); // the nose
  c.fillStyle = '#2a2420'; ell(c, 23.4, 3.6, 6, 2.4, -.1); c.fill(); // hair, frozen flat
  c.fillStyle = '#3a454c'; c.fillRect(15, 18, 18, 8); c.fillStyle = '#9b5420'; c.globalAlpha = .55; c.fillRect(15, 19.6, 18, 1.2); c.globalAlpha = 1; // the suit
  c.fillStyle = 'rgba(175,205,220,.2)'; c.fillRect(10, -4, 27, 30); // the ice over it
  c.fillStyle = 'rgba(240,248,250,.12)'; c.beginPath(); c.moveTo(14, 2); c.lineTo(30, 0); c.lineTo(17, 12); c.closePath(); c.fill(); // a sheen
  c.strokeStyle = 'rgba(220,236,244,.55)'; c.lineWidth = .45; c.beginPath();
  c.moveTo(15, 3); c.lineTo(19, 7); c.lineTo(17, 14); c.lineTo(20, 22); c.moveTo(31, 2); c.lineTo(28, 9); c.lineTo(32, 15); c.stroke();
  c.restore();
  c.strokeStyle = 'rgba(214,230,238,.55)'; c.lineWidth = .8; c.beginPath(); c.moveTo(12, 13); c.lineTo(13, 1); c.lineTo(22, -3); c.lineTo(33, 0); c.stroke(); // the sheet's edge, rimed
  // the crown sloughing off in the later stages: raw meat under the snow, then the skull
  if (w > 0) {
    c.save(); c.translate(8, -27); c.rotate(.25); c.fillStyle = '#2a0508';
    c.beginPath(); c.moveTo(-9 - w * 2, 1); c.lineTo(-5, -3.4 - w); c.lineTo(1, -2.6); c.lineTo(6 + w * 2, -4 - w); c.lineTo(8 + w * 2, 1.6); c.lineTo(2, 4 + w); c.lineTo(-4, 2.6); c.closePath(); c.fill();
    c.fillStyle = '#6a0c12'; c.beginPath(); c.moveTo(-6 - w, .6); c.lineTo(-3.4, -2); c.lineTo(1.4, -1.6); c.lineTo(5 + w, -2.6); c.lineTo(5.6 + w, .8); c.lineTo(1, 2.6); c.closePath(); c.fill(); c.restore();
    if (w > 1) { c.fillStyle = PAL.boneD; ell(c, 6, -29, 3.6, 2, .25); c.fill(); c.fillStyle = PAL.bone; ell(c, 5.6, -29.4, 2.4, 1.2, .25); c.fill(); }
  }
  c.restore();
  // shade over the whole mass: lit from the upper left, dark at the base
  c.save(); c.globalCompositeOperation = 'source-atop'; c.beginPath(); c.rect(-50, -50, 100, 100); shade(c, -2, -14, 44, 44, .16, .62); c.restore();
  // long hanks hanging off the underside and the crown's lee, frosted at the tips
  c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = -22 + i * 3.4 + r() * 2, y = 20 + Math.sin(i * .7) * 3 + r() * 2 - (i > 11 ? (i - 11) * 2 : 0), l = 5 + r() * 11;
    c.strokeStyle = i & 1 ? FUR : '#4c4438'; c.lineWidth = 1.2 + r() * .8;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.4, y + l * .6, x + .4, y + l); c.stroke();
    c.fillStyle = '#c9d8e0'; c.globalAlpha = .85; c.fillRect(x - .3, y + l - .8, 1.2, 1.6); c.globalAlpha = 1;
  }
  // one of the crew, reaching out of the crown: a forearm in a torn sleeve, the hand open, the fingers black with cold
  c.strokeStyle = '#1a1c1f'; c.lineWidth = 4.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(19, -26); c.quadraticCurveTo(23, -34, 22, -42); c.stroke();
  c.strokeStyle = '#4a4034'; c.lineWidth = 3.4; c.stroke();
  c.strokeStyle = '#8a7f6c'; c.lineWidth = 1; c.beginPath(); c.moveTo(19.6, -28); c.quadraticCurveTo(23, -34, 21.8, -40); c.stroke();
  c.fillStyle = '#8c4b1c'; c.globalAlpha = .6; c.fillRect(20.6, -34.4, 3, 1.2); c.globalAlpha = 1;
  c.fillStyle = '#7d878c'; ell(c, 21.6, -44, 2.6, 2, -.2); c.fill(); // the palm
  c.strokeStyle = '#7d878c'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(19.6, -44.6); c.lineTo(17.4, -48.4); c.moveTo(20.8, -45.6); c.lineTo(19.8, -50); c.moveTo(22.2, -45.8); c.lineTo(22.6, -50.2); c.moveTo(23.6, -45); c.lineTo(25.4, -48.4); c.moveTo(24, -43.4); c.lineTo(26.6, -43); c.stroke();
  c.fillStyle = '#121416'; c.fillRect(17, -49, 1, 1); c.fillRect(19.4, -50.6, 1, 1); c.fillRect(22.3, -50.8, 1, 1); c.fillRect(25.2, -49, 1, 1);
  c.fillStyle = 'rgba(220,236,246,.55)'; c.fillRect(19.4, -37, 1, 3);
  return L.c;
}
/** the face: long, bare and grey under a ruff of frozen fur, a brow like a shelf, the near socket (the eye goes in live),
 *  the far eye frozen shut under a lid of ice; the upper fangs. w = wound stage */
function bakeFace(w) {
  const L = layer(SZ * S, SZ * S), c = L.x, r = seeded(9024 + w * 31);
  c.scale(S, S); c.translate(O, O);
  // the ruff: hanks framing the face
  c.save(); ell(c, -10, 2, 21, 23, -.1); c.clip();
  c.beginPath(); c.rect(-40, -30, 70, 70); ell(c, -10, 2, 15.6, 17.6, -.1); c.clip('evenodd');
  c.fillStyle = FUR; c.fillRect(-40, -30, 70, 70);
  strands(c, r, -34, -24, 14, 28, 170, FURL, 4.4, 1.9, 3, .7);
  strands(c, r, -34, -24, 14, 28, 110, '#221e1a', 4, 1.8, 3, .7);
  speck(c, r, -34, -24, 14, 28, 34, '#c8d4da');
  c.restore();
  // the bare face, long in the muzzle
  c.save(); ell(c, -10, 2, 16, 18, -.1); c.clip();
  c.fillStyle = SKIN; c.fillRect(-28, -18, 40, 42);
  blotch(c, r, -26, -16, 8, 22, 16, SKIND, 1.5, 4.5, .65);
  blotch(c, r, -26, -16, 8, 22, 8, PAL.bruiseD, 1.2, 3, .5);
  blotch(c, r, -26, -10, 8, 20, 4 + w * 4, '#3a080c', 1, 2.8, .6);
  blotch(c, r, -26, -16, 8, 22, 8, '#8a959c', .8, 2, .3); // frostbite: the skin gone white in patches
  speck(c, r, -26, -16, 8, 22, 40, '#1a1d20');
  ell(c, -10, 2, 16, 18, -.1); shade(c, -12, -2, 16, 18, .12, .72);
  c.restore();
  // the brow: a shelf of bone over both eyes, rimed, the fur growing down off it
  c.fillStyle = SKIND; c.beginPath(); c.moveTo(-27, -8); c.quadraticCurveTo(-13, -17.5, 4, -12.6); c.lineTo(3, -9.6); c.quadraticCurveTo(-12, -12.4, -27, -5.6); c.fill();
  c.fillStyle = '#596168'; c.beginPath(); c.moveTo(-25, -9); c.quadraticCurveTo(-13, -16.4, 2, -12.6); c.lineTo(1.6, -12); c.quadraticCurveTo(-13, -15.2, -25, -8.2); c.fill();
  strands(c, r, -26, -17, 3, -12, 46, FUR, 3, -1.4, .8, .7);
  c.fillStyle = '#d2e0e6'; for (let i = 0; i < 9; i++) c.fillRect(-25 + i * 3 + r(), -9.6 + Math.sin(i) * .6, .7, 1.2 + r() * 2); // rime hanging off it
  // the near socket: a deep dark well the live eye sits in (centre -5, -2), sunk under the brow
  c.fillStyle = '#0b0809'; ell(c, -5, -1.6, 9.2, 8, -.1); c.fill();
  c.fillStyle = '#2a0a0d'; ell(c, -4.4, 4.6, 7, 2.6, 0); c.fill(); // the sagging lower lid, raw
  c.fillStyle = '#5a1116'; ell(c, -4.6, 4.2, 5.4, 1.4, 0); c.fill();
  // the far eye: frozen shut, glazed over with ice, a frozen tear
  c.fillStyle = '#20262a'; ell(c, -21.4, -3.6, 3.4, 2.2, -.2); c.fill();
  c.fillStyle = 'rgba(190,218,232,.6)'; ell(c, -21.4, -4, 3, 1.5, -.2); c.fill();
  c.strokeStyle = '#111416'; c.lineWidth = .6; c.beginPath(); c.moveTo(-24.4, -3.2); c.lineTo(-18.6, -3.8); c.stroke();
  c.fillStyle = '#b8d2de'; c.fillRect(-22, -2.4, .7, 3.6);
  // the nose: flat, the bridge split, two black slits, crusted
  c.fillStyle = SKIND; ell(c, -21.4, 5, 3.6, 2.6, .25); c.fill();
  c.fillStyle = '#070606'; ell(c, -23.2, 6, .8, 1.5, .5); c.fill(); ell(c, -20.2, 6.6, .8, 1.5, .3); c.fill();
  c.fillStyle = '#5a0a10'; c.fillRect(-23.4, 7.2, .8, 3.4);
  // the upper lip, slack, the black gum and a few long fangs (no row of teeth: it isn't grinning)
  c.fillStyle = '#16090b'; c.beginPath(); c.moveTo(-27, 10.6); c.quadraticCurveTo(-12, 12.2, 5, 9.6); c.lineTo(5, 12); c.quadraticCurveTo(-12, 14.4, -27, 12.8); c.fill();
  c.fillStyle = '#3a1418'; c.beginPath(); c.moveTo(-26, 11.6); c.quadraticCurveTo(-12, 13.4, 4, 10.8); c.lineTo(4, 11.6); c.quadraticCurveTo(-12, 14, -26, 12.4); c.fill();
  const FX = [-23.5, -19.6, -8.4, -1.5], FL = [7.2, 3.4, 4.4, 6.4];
  for (let i = 0; i < FX.length; i++) {
    const x = FX[i], l = FL[i], y = 12.6 + (x + 27) * .02;
    c.fillStyle = '#9c8a5e'; c.beginPath(); c.moveTo(x - 1.1, y); c.lineTo(x + 1.1, y + .2); c.lineTo(x + .3, y + l); c.fill();
    c.fillStyle = '#c4b07e'; c.beginPath(); c.moveTo(x - .7, y + .1); c.lineTo(x + .1, y + .2); c.lineTo(x + .1, y + l * .85); c.fill();
  }
  c.fillStyle = '#5a0a10'; c.fillRect(-19.8, 16, .7, 2.4);
  if (w > 0) { // a split down the cheek, then the cheek gone to the bone
    c.strokeStyle = '#2a0508'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-16, -6); c.quadraticCurveTo(-12.6, 0, -15, 7.6); c.stroke();
    c.strokeStyle = PAL.blood; c.lineWidth = .7; c.stroke();
    if (w > 1) { c.fillStyle = PAL.boneD; ell(c, 1.6, 4.4, 4, 3, .4); c.fill(); c.fillStyle = '#b5ab8c'; ell(c, 1.2, 3.8, 3, 2, .4); c.fill(); c.fillStyle = '#2a0508'; c.fillRect(-.4, 3, 3, .7); }
  }
  return L.c;
}
/** the lower jaw, hinged at (5, 11): drawn rotated open by the pose. w = wound stage */
function bakeJaw(w) {
  const L = layer(SZ * S, SZ * S), c = L.x, r = seeded(4471 + w * 13);
  c.scale(S, S); c.translate(O, O);
  c.fillStyle = '#0d0405'; c.beginPath(); c.moveTo(-26, 11.4); c.quadraticCurveTo(-10, 14, 5, 10.6); c.lineTo(5, 19); c.quadraticCurveTo(-10, 26, -23, 21); c.closePath(); c.fill(); // the mouth's dark
  c.fillStyle = '#2a0b0e'; ell(c, -12, 17.4, 6, 2, -.1); c.fill(); // the tongue, black-red, lolling
  c.save(); c.beginPath(); c.moveTo(-25, 18); c.quadraticCurveTo(-10, 23, 6, 14); c.lineTo(7, 22); c.quadraticCurveTo(-8, 32, -22, 26.5); c.closePath(); c.clip();
  c.fillStyle = SKIN; c.fillRect(-30, 10, 40, 26);
  blotch(c, r, -26, 12, 8, 32, 10, SKIND, 1.4, 3.6, .65);
  strands(c, r, -26, 22, 8, 34, 70, FUR, 4.4, 1.6, .7, .7); // the beard, frozen stiff
  strands(c, r, -26, 22, 8, 34, 30, FURL, 4, 1.6, .7, .5);
  c.restore();
  // two lower fangs, broken
  c.fillStyle = '#a8966a';
  c.beginPath(); c.moveTo(-21.6, 19.6); c.lineTo(-19.8, 19.4); c.lineTo(-20.8, 15.6); c.fill();
  c.beginPath(); c.moveTo(-5.4, 18.6); c.lineTo(-3.8, 18); c.lineTo(-4.8, 15.8); c.fill();
  // icicles of frozen drool off the chin, and the beard's frosted tips
  for (let i = 0; i < 5; i++) {
    const x = -20 + i * 4.6 + r() * 2, y = 26 + i * .3, l = 3 + r() * 6;
    c.fillStyle = '#9fbccb'; c.beginPath(); c.moveTo(x - .8, y); c.lineTo(x + .8, y); c.lineTo(x, y + l); c.fill();
    c.fillStyle = '#e0eef4'; c.fillRect(x - .2, y, .5, l * .6);
  }
  c.fillStyle = PAL.blood; c.fillRect(-12, 25, 1, 2.4 + w * 2.4);
  return L.c;
}
function bake() {
  BK = [0, 1, 2].map((w) => ({ back: bakeBack(w), face: bakeFace(w), jaw: bakeJaw(w) }));
}
/** warm-up slice: bakes all of it (~3 ms on the desktop; it builds on the first draw otherwise) */
export function warmSnowman() { if (!BK) bake(); return false; }

// the drips a still frame can't hold, boss-local: meltwater off the hanks, blood off the neck; then the opened wounds
const ENDS = [[-14, 30, 9, 83], [4, 32, 7, 101], [36, 44, 9, 67], [-2, 34, 5, 119]];
const WOUNDS = [[10, -20, 6, 53], [-15, 7, 6, 61], [2, 6, 7, 41], [22, 20, 7, 47]];

/** the eye in its socket, looking along a (the choir's gaze), k = the glare (the tell): the heavy lid draws back and the
 *  cornea frosts white as it builds, the pupil shrinking to a point */
function eyeBall(c, a, k, w) {
  const cx = -5, cy = -1.6, R = 6.4, px = Math.cos(a) * 2.2, py = Math.sin(a) * 1.8;
  c.save(); ell(c, cx, cy, 8.4, 7.2, -.1); c.clip();
  c.fillStyle = '#8f8a70'; c.fillRect(cx - 9, cy - 8, 18, 16); // the white gone yellow-grey
  c.fillStyle = '#9c2a26'; // the veins, heavier as it is hurt
  for (let i = 0; i < 6 + w * 3; i++) { const b = i * 1.9 + .4, rr = R * (.55 + (i & 1) * .2); c.fillRect(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, 2, .6); }
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(cx + 1.4, cy + 2, R + 2, 0, TAU); c.arc(cx - .4, cy - .6, R + 1, 0, TAU, true); c.fill('evenodd');
  c.fillStyle = k > .3 ? '#cfe6f2' : '#5d7f8e'; c.beginPath(); c.arc(cx + px, cy + py, 3.6, 0, TAU); c.fill(); // the iris: grey ice
  c.fillStyle = k > .3 ? '#8fc0da' : '#36525e'; c.beginPath(); c.arc(cx + px, cy + py, 3.6, 0, TAU); c.arc(cx + px, cy + py, 2.6, 0, TAU, true); c.fill('evenodd');
  c.fillStyle = '#050606'; c.beginPath(); c.arc(cx + px * 1.1, cy + py * 1.1, k > .3 ? .8 : 1.7, 0, TAU); c.fill();
  c.fillStyle = `rgba(215,232,242,${.14 + .4 * k})`; c.beginPath(); c.arc(cx + px * .6, cy + py * .6, 4.6, 0, TAU); c.fill(); // frost on the cornea
  c.fillStyle = 'rgba(232,242,246,.8)'; c.fillRect(cx - 2.6, cy - 3.2, 1.2, .9); // the wet point
  // the lid: heavy, grey, half down over it; it draws back on the glare
  const lid = (1 - Math.min(1, k * 1.8)) * 3.2 + .6;
  c.fillStyle = SKIND; c.beginPath(); c.moveTo(cx - 10, cy - 9); c.lineTo(cx + 10, cy - 9); c.lineTo(cx + 10, cy - 7 + lid); c.quadraticCurveTo(cx, cy - 5.6 + lid * 1.3, cx - 10, cy - 7 + lid); c.fill();
  c.fillStyle = '#1b1f22'; c.beginPath(); c.moveTo(cx - 10, cy - 7 + lid); c.quadraticCurveTo(cx, cy - 5.6 + lid * 1.3, cx + 10, cy - 7 + lid); c.lineTo(cx + 10, cy - 6.2 + lid); c.quadraticCurveTo(cx, cy - 4.8 + lid * 1.3, cx - 10, cy - 6.2 + lid); c.fill();
  c.restore();
}

function drawSnowman(c, e) {
  const s = fxs(e), t = e.t, tel = e.st === 'tel' ? e.wt / 40 : 0;
  stepParts(s);
  trackDeath(e, DEATH);
  if (s.ev === 'idle>tel') snd('gross_gargle', .55, .4); // the choir's tell sound, kept
  if (s.ev === 'tel>idle') { spray(s, e.x - 10, e.y, 10, '#8a1a1a', 1.6, 1.1, .3); spray(s, e.x - 10, e.y, 6, '#c8dcea', 1.4, .8, .2); }
  if (!BK) bake();
  if (e.dead || e.hp <= 0) { drawDead(c, 0, 0); return; }
  const w = woundStage(e), B = BK[w];
  const a = e.st === 'tel' ? e.ha : Math.atan2($.P.y - e.y, $.P.x - (e.x - 10));
  const ox = tel > .45 ? (hash(t * 1.37) * 3 | 0) - 1 : 0; // the choir's whole-pixel tremble on the tell
  const tk = e.tk != null && e.t - e.tk < 3; // a hit the half floor held back: a flinch
  // the jaw: it hangs and works on the breath; on the tell it drops wide (the gargle); a hit snaps it
  const br = breath(t, 6, 120 - w * 22, 5) / 5;
  const jaw = e.flash ? (tk ? .1 : .32) : tel ? .18 + .22 * Math.min(1, tel * 1.6) + (tel > .45 ? twitch(t, 3, 4) * .03 : 0) : .05 + br * .1;
  const bob = e.flash || tel ? 0 : Math.round(br * 1.4);
  c.save(); c.translate(ox, bob);
  c.drawImage(B.back, -O, -O, SZ, SZ);
  c.save(); c.translate(5, 11); c.rotate(-jaw); c.translate(-5, -11); c.drawImage(B.jaw, -O, -O, SZ, SZ); c.restore();
  c.drawImage(B.face, -O, -O, SZ, SZ);
  eyeBall(c, a, tel, w);
  c.restore();
  // the wet: meltwater and blood off the hanks and the neck; the wounds bleed more with each stage
  for (let i = 0; i < ENDS.length; i++) { const h = ENDS[i]; strand(c, s, e, 60 + i, h[0], h[1] + bob, h[2], 1, i === 2 ? 'rgba(62,8,14,.9)' : 'rgba(170,196,210,.55)', h[3], i === 2 ? '#5a0a12' : '#b8d2e0', 1.3); }
  for (let i = 0; i < w * 2 && i < WOUNDS.length; i++) { const h = WOUNDS[i]; strand(c, s, e, 70 + i, h[0], h[1] + bob, h[2], 1 + .2 * w, 'rgba(96,6,14,.95)', h[3], '#8a0c14', .6); }
  if (e.flash && !tk && rnd() < .55 * GROSS) emit(s, e.x + rn(-14, 14), e.y + rn(-14, 12), rn(-1.6, 1.6), rn(-1.8, .2), rnd() < .5 ? '#7a0a12' : '#cfdfe8', rn(.8, 1.6), 0, 60); // blood and snow knocked off it
  if (rnd() < .05 * s.dt) emit(s, e.x + rn(-20, 30), e.y + rn(-24, 20), rn(-.2, .2), rn(.1, .4), '#dfe9ee', rn(.6, 1), 0, 80, .02); // snow sifting off
  // the tell, as the choir's: blood and ice rising off the eye, the cornea throwing ice light down the fan line
  if (tel > 0 && rnd() < (.1 + tel * .4) * s.dt) emit(s, e.x - 10 + rn(-3, 3), e.y + rn(-3, 3), rn(-.6, .2), rn(-.4, .6), hash(t) < .6 ? '#a8201e' : '#d8eef8', rn(.6, 1.1), 0, 24, .05);
  // its breath, smoking in the cold off the open mouth
  if (((t >> 3) & 7) === 0 && rnd() < .4 * s.dt) emit(s, e.x - 22, e.y + 16 + bob, rn(-.5, -.2), rn(-.3, -.1), 'rgba(210,228,238,.5)', rn(1.4, 2.2), 0, 30, -.01);
  drawParts(c, s, e);
  if (tel) {
    c.globalCompositeOperation = 'lighter';
    glowC(c, -10 + ox, 0, 7 + tel * 13, '160,215,255', .2 + .55 * tel);
    c.globalCompositeOperation = 'source-over';
  }
}

// ---------------- the death ----------------
// The choir's death plays its baked 'die' list where it fell (baked.ts). This one is drawn: the eye bursts, the jaw
// drops away, the snow slumps off it in a sheet as it falls, and the gore pours (the choir's own pour).
const DEATH = {
  k: 'choir', body: false, len: 110, fall: .02,
  gore: (x, y, age) => pour(x - 2, y, age, { w: 15, h: 15, jets: 6, len: 80, meat: 18, rope: 6 }),
  draw: (c, d, end) => { c.save(); c.globalAlpha *= d.age > end - 24 ? (end - d.age) / 24 : 1; drawDead(c, d.x, d.y, d.age); c.restore(); },
};
function drawDead(c, x, y, age = 0) {
  if (!BK) bake();
  const B = BK[2], k = Math.min(1, age / 50);
  c.save(); c.translate(x, y);
  c.globalAlpha *= 1 - k * .25;
  c.save(); c.translate(0, k * 8); c.rotate(k * .25); c.drawImage(B.back, -O, -O, SZ, SZ); c.restore();
  if (k > 0) { c.save(); c.globalAlpha *= .8 * (1 - k); c.translate(k * 4, 10 + k * 30); c.scale(1, 1 - k * .5); c.drawImage(B.back, -O, -O, SZ, SZ); c.restore(); } // a sheet of the snow slumping off
  c.save(); c.translate(-2 - k * 4, 6 + k * 26); c.rotate(-.6 - k * .9); c.translate(-5, -11); c.drawImage(B.jaw, -O, -O, SZ, SZ); c.restore(); // the jaw, gone
  c.save(); c.translate(0, k * 6); c.rotate(k * .18); c.drawImage(B.face, -O, -O, SZ, SZ);
  // the socket, burst: dark, wet, the frost gone red
  c.fillStyle = '#2a0406'; ell(c, -5, -2, 9.4, 8.4, -.1); c.fill();
  c.fillStyle = PAL.blood; ell(c, -4.4, 1.6, 6.4, 4, 0); c.fill();
  c.fillStyle = 'rgba(200,190,160,.6)'; ell(c, -6.6, -3.4, 2.6, 1.6, .4); c.fill();
  c.restore();
  c.restore();
}

// ---------------- the frozen crewmen (its two nailbars) ----------------
// A nailbar is 14 x 31, its nails pointing -x, roots at x 2, tips at x -9 (gross/mid/choir.ts TIPY). Here: a crewman
// stood upright in a column of dirty ice, icicles where the nails were, the same tips, the same sing.
const TIPY = [-12, -6, 0, 6, 12];
let BARS = null;
function bakeBar(d, i) {
  const L = layer(24 * 3, 40 * 3), c = L.x, r = seeded(2301 + d * 7 + i * 101);
  c.scale(3, 3); c.translate(14, 20);
  // one of the crew, frozen stiff upright, glazed in ice: the head lolled to one side, the suit torn and crusted,
  // run through with icicles where the nails were
  const SUIT = i ? '#6e4424' : '#4f5a63', SUITD = i ? '#3e2614' : '#2c3339';
  c.fillStyle = 'rgba(160,190,205,.45)'; // the glaze: a rim of ice around the whole body
  c.beginPath(); c.moveTo(-1, -18); c.lineTo(3.6, -17); c.lineTo(5.4, -9); c.lineTo(5.4, 16.6); c.lineTo(-4.4, 16.8); c.lineTo(-4.8, -8.4); c.lineTo(-3.4, -16); c.closePath(); c.fill();
  // the body
  c.fillStyle = SUITD; c.beginPath(); c.moveTo(-4, -8.4); c.quadraticCurveTo(0, -10, 4.6, -8.6); c.lineTo(4.4, 8); c.lineTo(3.4, 16); c.lineTo(.8, 16); c.lineTo(.4, 9); c.lineTo(-.6, 16); c.lineTo(-3.4, 16); c.lineTo(-4, 8); c.closePath(); c.fill();
  c.fillStyle = SUIT; c.beginPath(); c.moveTo(-3.2, -7.8); c.quadraticCurveTo(0, -9.2, 3.8, -8); c.lineTo(3.6, 7.6); c.lineTo(-3.2, 7.6); c.closePath(); c.fill();
  c.fillStyle = '#c8722a'; c.globalAlpha = .7; c.fillRect(-3.2, -1.4, 7, .9); c.globalAlpha = 1; // the reflective band
  c.fillStyle = '#9aa3a6'; c.globalAlpha = .55; c.fillRect(1.2, -6.6, 1.8, 1.2); c.globalAlpha = 1; // the name patch, unreadable
  // the arms: crossed over the chest, or hanging stiff
  c.strokeStyle = SUITD; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath();
  if (i) { c.moveTo(-3.2, -6.6); c.lineTo(2.2, -2.4); c.moveTo(3.6, -6.6); c.lineTo(-1.8, -2.6); } else { c.moveTo(-3.8, -7); c.lineTo(-4.2, 5); c.moveTo(4.2, -7); c.lineTo(4.4, 4.4); }
  c.stroke();
  c.fillStyle = '#7f898e'; if (i) { c.fillRect(1.8, -3, 1.4, 1.2); c.fillRect(-2.4, -3.2, 1.4, 1.2); } else { c.fillRect(-4.8, 4.6, 1.4, 1.6); c.fillRect(3.8, 4, 1.4, 1.6); } // the hands
  // the head, lolled over, frost in the hair, the mouth open
  c.save(); c.translate(.4, -12.4); c.rotate(i ? .38 : -.3);
  c.fillStyle = '#2c2420'; ell(c, 0, -.8, 3.1, 3.4); c.fill(); // hair
  c.fillStyle = '#86908f'; ell(c, -.3, .4, 2.5, 2.9); c.fill(); // the face, grey-white
  shade(c, -.3, .4, 2.5, 2.9, .05, .55);
  c.fillStyle = '#141a1d'; c.fillRect(-1.6, -.4, 1, .5); c.fillRect(.4, -.5, 1, .5); ell(c, -.4, 1.9, .7, .9); c.fill();
  c.fillStyle = '#e6eef0'; c.fillRect(-2.4, -3.4, 4.6, .8);
  c.restore();
  if (d) { blotch(c, r, -3, -12, 4, 12, 6, '#3a070b', .8, 2, .8); c.fillStyle = PAL.blood; c.fillRect(-.2, -8.4, 1, 7); c.fillRect(2.2, 2, .8, 5); }
  // frost: crust along the edges and the shoulders, rime on the folds
  c.fillStyle = 'rgba(214,232,240,.7)'; c.fillRect(-3.8, -8.4, 8.2, .9); speck(c, r, -4, -10, 5, 16, 22, '#dce8ee');
  // the icicles where the nails were, through him: roots at x 2, tips at x -9; dirty at the root, clear at the tip
  for (let k = 0; k < TIPY.length; k++) {
    const y = TIPY[k], l = d && k === 3 ? 4 : 0; // a broken one when it is hurt
    c.fillStyle = '#7f9fb2'; c.beginPath(); c.moveTo(2, y - 1.7); c.lineTo(-9 + l, y + .1); c.lineTo(2, y + 1.7); c.fill();
    c.fillStyle = '#d6eaf4'; c.beginPath(); c.moveTo(-2, y - .8); c.lineTo(-8.4 + l, y); c.lineTo(-2, y + .2); c.fill();
    c.fillStyle = 'rgba(110,8,16,.8)'; c.fillRect(-4.4, y - .7, 1.2, 1.4); // where it went in
  }
  return L.c;
}
/** a nailbar whose parent is the choir, in holiday: a frozen crewman. Singing (e.sing 36..0): the choir's own tip glints */
export function drawCrewBar(c, e) {
  if (!BARS) BARS = [[bakeBar(0, 0), bakeBar(0, 1)], [bakeBar(1, 0), bakeBar(1, 1)]];
  const d = e.hp < e.max * .5 ? 1 : 0, T = $.T || 0, sing = e.sing > 0 ? 1 - e.sing / 36 : 0, i = (e.i || 0) & 1;
  const sway = Math.round(Math.sin(T * .03 + i * 2) * .6);
  c.drawImage(BARS[d][i], -14, -20 + sway, 24, 40);
  if (sing) {
    c.fillStyle = `rgba(225,242,252,${.3 + .5 * sing})`; // rime racing up the icicles
    for (let k = 0; k < TIPY.length; k++) c.fillRect(-9 + (1 - sing) * 5, TIPY[k] - .5 + sway, 1 + sing * 4, 1);
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < TIPY.length; k++) {
      const fl = hash((T >> 2) * 1.9 + k * 7.3 + (e.i || 0)) < .35 ? .3 : 1; // each tip catches the light on its own beat (the choir's)
      glowC(c, -9, TIPY[k] + sway, 2 + sing * 4, '215,240,255', (.25 + .6 * sing) * fl);
    }
    c.globalCompositeOperation = 'source-over';
  }
}

export default drawSnowman;
