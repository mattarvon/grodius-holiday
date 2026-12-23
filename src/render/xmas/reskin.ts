// @ts-nocheck
// HOLIDAY GRODIUS reskins: render-only stand-ins for existing kinds, same hitboxes, same tells, same sim.
//   mutant -> the YETI: a gaunt, hunched thing in long yellowed fur, matted with frost and old blood, a bare grey face
//             split too wide. The mutant's red eye-and-hand flare on its tell is kept exactly (ai-code.md: the tell
//             is the contract, the skin is not).
//   hatch  -> a REINDEER CALF: skinned along one flank, legs folded under it, the stumps of its first antlers, a
//             bridle bell. It flies the same line the eyeball did, at the same 5 px hit radius.
//   pods   -> PRESENTS: a parcel in wet dark paper tied with the slot's own colour, so the pod's read (colour, label,
//             ring) is unchanged.
// Art bakes once into offscreen layers on first draw (seeded, paint.ts); per-frame work is drawImage plus a few strokes.
import { $ } from '../../state';
import { TAU } from '../../core';
import { glow, light } from '../util';
import { PAL, blotch, drip, ell, layer, seeded, shade, speck, strands } from './paint';

const S = 2; // bake scale: 2 layer px per game px
let YB = null, RD = null;

// ---------------- the yeti ----------------
// An upright ape, not a ball of wool: a tall wedge of a torso, broad at the shoulders, the head sunk low and forward
// between them, arms long enough to knuckle-walk, short bowed legs. The fur hangs in long straight hanks (the silhouette
// is ragged, never round); bare grey skin on the face, the hands and the soles; old blood matted into the chest.
const YO = { x: 30, y: 40, w: 60, h: 62 }; // layer origin and size in game px (feet at local y 18)
const SKIN = '#5d666f', SKIND = '#3b4149', SKINL = '#7d8790';
function torsoPath(c) {
  c.beginPath();
  c.moveTo(-7, -23); c.quadraticCurveTo(0, -29, 9, -21); // the hump over the shoulders
  c.quadraticCurveTo(14, -12, 11, -2); c.quadraticCurveTo(10, 5, 7, 8); // the back
  c.lineTo(-5, 8); c.quadraticCurveTo(-10, 2, -11, -7); // the gut
  c.quadraticCurveTo(-12, -15, -7, -23); c.closePath();
}
function bakeYeti() {
  const L = layer(YO.w * S, YO.h * S), c = L.x, r = seeded(9187);
  c.scale(S, S); c.translate(YO.x, YO.y);
  // the torso: dark roots under, pale hanks over, hanging straight down
  c.save(); torsoPath(c); c.clip();
  c.fillStyle = PAL.furDD; c.fillRect(-16, -32, 34, 44);
  strands(c, r, -13, -30, 14, 6, 160, PAL.furD, 9, Math.PI / 2, .25, 1.1);
  strands(c, r, -12, -30, 12, 4, 80, PAL.fur, 8, Math.PI / 2, .2, .8);
  strands(c, r, -13, -24, 14, 6, 50, PAL.furDD, 7, Math.PI / 2, .2, .9); // dark partings between the hanks
  strands(c, r, -12, -26, 6, 2, 40, '#ddd4bb', 6, Math.PI / 2, .2, .5); // the lit side's palest hair
  blotch(c, r, -12, -16, -3, 2, 7, PAL.bloodD, 1.5, 3.5, .7); // the chest, matted with old blood
  blotch(c, r, -11, -12, -5, -4, 4, PAL.clot, 1, 2, .6);
  torsoPath(c); shade(c, -1, -10, 13, 19, .14, .7);
  c.restore();
  // the ragged hem: hanks hanging past the hips, frost beaded on the tips
  c.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = -9 + i * 1.6 + r() * .8, y = 4 + r() * 3, l = 4 + r() * 7;
    c.strokeStyle = i & 1 ? PAL.furD : PAL.fur; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .6, y + l * .6, x + (r() - .5) * 1.5, y + l); c.stroke();
    if (r() < .5) { c.fillStyle = PAL.frost; c.fillRect(x, y + l - .4, 1, 1); }
  }
  // the head, sunk between the shoulders and thrust forward: a crested skull, heavy brow, a long grey muzzle (drawn
  // 1.35x about the neck, so the face carries at phone size)
  c.save(); c.translate(-8, -20); c.scale(1.35, 1.35); c.translate(8, 20);
  c.save(); c.beginPath(); c.moveTo(-5, -27); c.quadraticCurveTo(-8, -32, -13, -29); c.quadraticCurveTo(-18, -26, -19, -21);
  c.quadraticCurveTo(-19, -16, -15, -14); c.quadraticCurveTo(-9, -14, -5, -18); c.closePath(); c.clip();
  c.fillStyle = PAL.furD; c.fillRect(-20, -33, 16, 20);
  strands(c, r, -16, -33, -4, -20, 40, PAL.fur, 5, Math.PI / 2 + .3, .4, .7);
  // the bare face: grey skin from the brow down
  c.fillStyle = SKIN; c.beginPath(); c.moveTo(-12, -25); c.quadraticCurveTo(-18, -25, -19.5, -20); c.quadraticCurveTo(-19, -15, -14, -14.5); c.quadraticCurveTo(-10, -16, -10, -21); c.closePath(); c.fill();
  blotch(c, r, -19, -25, -10, -14, 6, SKIND, .8, 2, .7);
  c.fillStyle = SKINL; c.fillRect(-18.5, -21.5, 3, .8); // light down the muzzle
  c.restore();
  c.fillStyle = '#23272c'; c.beginPath(); c.moveTo(-19, -23.5); c.quadraticCurveTo(-15, -26, -10, -24); c.lineTo(-10, -22.8); c.quadraticCurveTo(-15, -24.4, -19, -22.4); c.fill(); // the brow ridge
  c.fillStyle = '#07080a'; ell(c, -15.6, -22, 1.3, .9); c.fill(); ell(c, -12.4, -21.8, 1.1, .8); c.fill(); // deep sockets
  c.fillStyle = '#c9cdb6'; c.fillRect(-16, -22.4, .6, .6); c.fillRect(-12.7, -22.2, .6, .6); // a wet point in each
  c.fillStyle = '#16181b'; c.fillRect(-19.6, -20, 1.4, 1); // the nostril
  // the mouth: the jaw hangs open a little, gums and long yellow canines, a frozen string of spit
  c.fillStyle = '#1a0608'; c.beginPath(); c.moveTo(-19.4, -17.6); c.quadraticCurveTo(-15, -16, -11.5, -17.6); c.lineTo(-12.5, -15.6); c.quadraticCurveTo(-16, -14.6, -19, -16.2); c.fill();
  c.fillStyle = PAL.tooth; c.fillRect(-18.6, -17.4, .8, 2); c.fillRect(-14, -17, .8, 1.8); c.fillRect(-16.4, -16.9, .6, 1);
  c.fillStyle = PAL.blood; c.fillRect(-17.6, -15.8, 3.6, .7);
  drip(c, -17, -15.4, 5, PAL.ice, .7);
  // the fur round the face, a mane over the shoulders
  strands(c, r, -12, -31, -2, -22, 30, PAL.fur, 6, Math.PI / 2 + .5, .5, .8);
  c.restore();
  c.save(); torsoPath(c); c.clip(); speck(c, r, -14, -32, 14, 8, 26, PAL.frost); c.restore(); // frost beaded in the fur
  YB = L.c;
}
/** one long fur-hung arm or leg from (x0, y0) through (mx, my) to (x1, y1), w thick, a bare grey hand or foot */
function limb(c, x0, y0, x1, y1, w, mx, my, hair) {
  c.lineCap = 'round';
  c.strokeStyle = PAL.furDD; c.lineWidth = w + 1.4;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
  c.strokeStyle = PAL.furD; c.lineWidth = w; c.stroke();
  c.strokeStyle = PAL.fur; c.lineWidth = w * .45; c.setLineDash([2.2, 1.4]);
  c.beginPath(); c.moveTo(x0 - .7, y0 - .5); c.quadraticCurveTo(mx - .7, my - .5, x1 - .4, y1 - .7); c.stroke();
  c.strokeStyle = PAL.furDD; c.lineWidth = w * .25; c.lineDashOffset = 1.8;
  c.beginPath(); c.moveTo(x0 + .8, y0 + .6); c.quadraticCurveTo(mx + .8, my + .6, x1 + .5, y1); c.stroke();
  c.setLineDash([]); c.lineDashOffset = 0;
  if (hair) { // long hanks hanging off it: the ragged silhouette
    c.lineWidth = .9;
    c.beginPath();
    for (let i = 1; i < 6; i++) {
      const t = i / 6, u = 1 - t, px = u * u * x0 + 2 * u * t * mx + t * t * x1, py = u * u * y0 + 2 * u * t * my + t * t * y1;
      c.moveTo(px, py + w * .3); c.lineTo(px + hair * .6, py + w * .3 + 4 + (i & 1) * 2);
    }
    c.strokeStyle = PAL.fur; c.stroke();
  }
  c.fillStyle = SKIN; ell(c, x1, y1, w * .55, w * .42); c.fill();
  c.fillStyle = SKIND; ell(c, x1 + .4, y1 + .5, w * .4, w * .25); c.fill();
}
/** long black claws hooked off a hand */
function claws(c, x, y) {
  c.strokeStyle = '#0d0e10'; c.lineWidth = .8;
  c.beginPath(); c.moveTo(x - 1.6, y + .6); c.lineTo(x - 3.6, y + 3); c.moveTo(x - .3, y + 1.4); c.lineTo(x - 1.6, y + 4); c.moveTo(x + 1, y + 1.4); c.lineTo(x + .4, y + 3.8); c.stroke();
}
export function drawYeti(c, e) {
  if (e.bk && !e.dead) { c.save(); c.scale(-1, 1); drawYeti0(c, e); c.restore(); return true; } // turned round (D61)
  drawYeti0(c, e);
  return true;
}
function drawYeti0(c, e) {
  if (!YB) bakeYeti();
  const s = e.dead ? 0 : Math.sin(e.t * .12), tel = !e.dead && e.st === 'tel', hurl = !e.dead && e.st === 'hurl';
  const p = tel ? e.wt / 44 : hurl ? 1 - e.wt / 34 : 0;
  const bob = e.dead ? 0 : Math.abs(s) * 1.4, sway = e.dead ? 0 : Math.sin(e.t * .06) * .6;
  // the far arm and the far leg first, in shadow
  limb(c, 9, -16 - bob, 13 - s * 4, 16, 4.6, 15, 0, 1);
  limb(c, 5, 5, 7 - s * 3, 17.5, 5, 9, 12, 0);
  // the body, rolling on the stride
  c.drawImage(YB, -YO.x + sway, -YO.y - bob, YO.w, YO.h);
  limb(c, -4, 5, -6 + s * 3, 17.5, 5.4, -8, 12, 0); // the near leg, bowed
  // the near arm: knuckle-walking, the hand swung down on the ground ahead; on the tell it tears a chunk of frozen
  // meat off its own flank and raises it overhead; on the hurl it brings it down and over
  let hx = -18 + s * 4, hy = 15, mx = -18, my = -2;
  if (tel) { hx = -10 - 3 * p; hy = -30 - 10 * p; mx = -20; my = -22; }
  else if (hurl) { hx = -22 - 6 * p; hy = -24 + 22 * p; mx = -12; my = -26; }
  limb(c, -6, -17 - bob, hx, hy, 5, mx, my - bob, -1);
  claws(c, hx, hy);
  if (tel && p > .25) { // the chunk in its fist: ice-glazed meat, dripping
    c.fillStyle = PAL.bloodD; ell(c, hx - 1, hy - 3, 3.2, 2.6, .4); c.fill();
    c.fillStyle = PAL.blood; ell(c, hx - 1.6, hy - 3.6, 2, 1.4, .4); c.fill();
    c.fillStyle = 'rgba(207,228,240,.7)'; c.fillRect(hx - 3, hy - 5, 2, 1);
  }
  if (e.dead) return;
  // frost breath on the cold, a thread of blood from the jaw
  const d = (e.t * .4) % 10;
  c.fillStyle = 'rgba(150,12,18,.85)';
  c.fillRect(-16, -15 + d - bob, 1, 2);
  if (((e.t >> 4) & 3) === 0) { c.fillStyle = 'rgba(207,228,240,.2)'; ell(c, -23 - (e.t & 15) * .3, -17 - bob, 3, 2); c.fill(); }
  if (tel || hurl) { // the tell, as the mutant's: eyes and the tearing hand flare red
    c.globalCompositeOperation = 'lighter';
    glow(-14, -22 - bob, 4 + 3 * p, '255,40,30', .5 + .4 * p * ((($.T >> 2) & 1) ? 1 : .5));
    glow(hx, hy, 6 + 6 * p, '255,60,40', .25 + .4 * p);
    c.globalCompositeOperation = 'source-over';
    light(e.x - 14, e.y - 22, 26, .6);
  }
}

// ---------------- the reindeer calf ----------------
const RO = { x: 11, y: 9, w: 24, h: 17 };
function bakeCalf(fold) {
  const L = layer(RO.w * 3, RO.h * 3), c = L.x, r = seeded(441 + fold);
  c.scale(3, 3); c.translate(RO.x, RO.y);
  // legs folded under (two gallop frames): thin, dark, hooves black
  c.strokeStyle = PAL.hideD; c.lineWidth = 1.1; c.lineCap = 'round';
  const k = fold ? 1 : 0;
  c.beginPath();
  c.moveTo(-3, 2); c.lineTo(-5 - k, 5); c.lineTo(-3 - k * 2, 6.5);
  c.moveTo(-1, 2); c.lineTo(-2 + k, 5.5); c.lineTo(0 + k, 6.2);
  c.moveTo(5, 1.5); c.lineTo(7 + k, 4.5); c.lineTo(6 + k * 2, 6.5);
  c.moveTo(7, 1); c.lineTo(9 - k, 4); c.lineTo(10.5 - k, 5.5);
  c.stroke();
  c.fillStyle = '#0c0807'; c.fillRect(-3.8 - k * 2, 6, 1.4, 1); c.fillRect(-.6 + k, 5.8, 1.4, 1); c.fillRect(5.4 + k * 2, 6, 1.4, 1); c.fillRect(10 - k, 5.1, 1.4, 1);
  // body
  c.save(); ell(c, 2, 0, 7, 3.4, .05); c.clip();
  c.fillStyle = PAL.hide; c.fillRect(-6, -4, 16, 8);
  blotch(c, r, -5, -4, 9, 4, 8, PAL.hideL, 1, 2.5, .6);
  c.fillStyle = '#b9aa8c'; c.fillRect(-6, 1.8, 16, 2); // pale belly
  // the flayed flank: hide peeled back to wet muscle and the ladder of ribs
  c.fillStyle = PAL.bloodD; ell(c, 3.5, -.2, 3.6, 2.2, .1); c.fill();
  c.fillStyle = PAL.blood; ell(c, 3, -.6, 2.4, 1.2, .1); c.fill();
  c.strokeStyle = PAL.boneD; c.lineWidth = .4;
  c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(1.4 + i * 1.3, -1.8); c.quadraticCurveTo(1.9 + i * 1.3, -.2, 1.6 + i * 1.3, 1.4); } c.stroke();
  ell(c, 2, 0, 7, 3.4, .05); shade(c, 2, 0, 7, 3.4, .15, .6);
  c.restore();
  // the curled peel of hide at the wound's edge
  c.fillStyle = PAL.hideD; c.beginPath(); c.moveTo(6.8, -2); c.quadraticCurveTo(9, -3, 8.2, -.4); c.quadraticCurveTo(7.6, -1.2, 6.8, -2); c.fill();
  // neck and head, reaching forward (left), muzzle dark, a filmed eye
  c.fillStyle = PAL.hide; c.beginPath(); c.moveTo(-3, -2.4); c.quadraticCurveTo(-6, -5, -7.5, -4.4); c.lineTo(-6.5, -1.6); c.quadraticCurveTo(-4.4, -.6, -3, .8); c.fill();
  c.save(); ell(c, -8, -4.4, 2.6, 1.8, -.25); c.clip();
  c.fillStyle = PAL.hide; c.fillRect(-11, -7, 6, 5);
  c.fillStyle = PAL.hideD; c.fillRect(-11, -4.6, 2.2, 3);
  ell(c, -8, -4.4, 2.6, 1.8, -.25); shade(c, -8, -4.4, 2.6, 1.8, .2, .55);
  c.restore();
  c.fillStyle = '#3a1010'; ell(c, -10.4, -4.2, .8, .7); c.fill(); // the nose: dark, raw, no glow (only one reindeer glows)
  c.fillStyle = '#c9c2a2'; c.fillRect(-8, -5.4, .9, .7); // the filmed eye
  // velvet stubs of first antlers, the velvet torn and hanging
  c.strokeStyle = PAL.antler; c.lineWidth = .7;
  c.beginPath(); c.moveTo(-7.2, -5.8); c.lineTo(-6.6, -8.4); c.lineTo(-7.6, -9.6); c.moveTo(-6.6, -8.4); c.lineTo(-5.4, -9.2);
  c.moveTo(-6.2, -5.8); c.lineTo(-5, -7.6); c.stroke();
  c.fillStyle = PAL.blood; c.fillRect(-6.9, -8.2, .6, 1.6);
  // the bridle strap and its bell
  c.strokeStyle = '#2a1810'; c.lineWidth = .5; c.beginPath(); c.moveTo(-9.6, -5.6); c.lineTo(-6.4, -3.2); c.lineTo(-4.6, -1.8); c.stroke();
  c.fillStyle = PAL.gilt; ell(c, -4.6, -.8, .9, .9); c.fill();
  c.fillStyle = PAL.giltD; c.fillRect(-4.8, -.4, .5, .5);
  // the tail end
  c.fillStyle = '#b9aa8c'; ell(c, 9, -1.6, 1, .9); c.fill();
  return L.c;
}
export function drawCalf(c, e) {
  if (!RD) RD = [bakeCalf(0), bakeCalf(1)];
  const d = e.fromLeft ? -1 : 1, ph = e.ph || 0, f = ((e.t + ph * 9) >> 3) & 1;
  const by = Math.sin(e.t * .25 + ph) * .8;
  c.save();
  c.scale(d, 1);
  c.drawImage(RD[f], -RO.x, -RO.y + by, RO.w, RO.h);
  // blood beading off the open flank, a glint on the bell when the house light catches it
  const q = (e.t + ph * 20) % 30;
  c.fillStyle = '#8a0f12';
  c.fillRect(4 + q * .15, 2 + by + q * .12, 1, 1);
  if (((e.t + ph * 7) & 31) < 3) { c.fillStyle = 'rgba(255,236,190,.9)'; c.fillRect(-5, -1.4 + by, 1, 1); }
  c.restore();
  return true;
}

// ---------------- presents (power-up pods) ----------------
/** the pod's body as a parcel: wet dark paper, tied with the slot colour hx, a crushed bow; the glow, ring and label stay */
export function drawPresent(c, x, y, hx, t) {
  const tilt = Math.sin(t * .07) * .12;
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = '#1b1216'; c.fillRect(-6, -4.5, 12, 9);   // paper, gone dark with damp
  c.fillStyle = '#2c1d22'; c.fillRect(-6, -4.5, 12, 2.2); // the lid
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(-6, 3, 12, 1.5);
  c.fillStyle = '#3c2a2e'; c.fillRect(-4.5, -.5, 1, 3); c.fillRect(2.6, 1.2, 1.6, .8); // creases and a tear
  c.fillStyle = hx; c.fillRect(-1, -4.5, 2, 9); c.fillRect(-6, -.8, 12, 1.6); // the ribbon, in the slot's colour
  c.beginPath(); c.moveTo(0, -4.5); c.quadraticCurveTo(-4.5, -9, -3.2, -4.6); c.moveTo(0, -4.5); c.quadraticCurveTo(4, -8, 3.4, -4.4); c.fill(); // bow
  c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-5, -4, 2, 1);
  c.restore();
}
