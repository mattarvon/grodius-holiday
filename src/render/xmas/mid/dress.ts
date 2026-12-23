// @ts-nocheck
// HOLIDAY GRODIUS: dressing drawn over the midbosses that keep their own baked art (render/xmas/hooks.ts over[k]), in the
// entity's local frame and under its hit flash. Each one stays clear of its kind's tells: nothing here is drawn over a
// telegraph point (the Womb's cord at (-2, -19), the Apprentice's mouth (-4, -23) and blade, the Brood's crown pit
// (-18, -4) and vent (-16, 6), the Saucer's eye, tumours, hatch and lash), and every glow keeps its own colour.
//   cyst     THE STOCKING          the placenta stuffed into a felt stocking hung off its rod, the felt split down the
//                                  front where it swelled through, the cuff's fur matted brown
//   prentice THE LITTLE HELPER     a limp felt elf's cap the hook was driven through, its bell gone green; a tag on a toe
//   brood    THE ORNAMENT MOTHER   glass baubles hung off its ribbons on wire hooks through the meat, one cracked, one
//                                  with something curled up inside; a sagging rope of tinsel
//   ufo      SQUID SAUCER 2000     its rim strung with a dead circuit of lights, a few still burning; icicles off the rim
// Bakes once (seeded, paint.ts); a frame draws cached layers plus a handful of glows. Render only, no sim reads.
import { $ } from '../../../state';
import { TAU, hash } from '../../../core';
import { SET } from '../../../save';
import { glowC } from '../../gross/midbosses';
import { PAL, blotch, ell, layer, seeded, shade, speck, strands } from '../paint';

const alive = (e) => !e.dead && e.hp > 0;
let L = null;
/** every layer, baked once: [canvas, origin x, origin y, scale] */
function bake() {
  L = { stock: bakeStocking(), cap: bakeCap(), tag: bakeTag(), baub: [0, 1, 2, 3].map(bakeBauble), tins: bakeTinsel() };
}
export function warmDress() { if (!L) bake(); return false; }

// ---------------- THE STOCKING (cyst) ----------------
// The body spans about x -23..25, y -24..38 under a rod at y -25. The felt is two torn halves either side of the
// placenta, the cuff slung over the rod, a curled toe at the lower right; the middle is left open (the cord, the tell).
function bakeStocking() {
  const S = 3, OX = 30, OY = 32, l = layer(62 * S, 76 * S), c = l.x, r = seeded(5521);
  c.scale(S, S); c.translate(OX, OY);
  const felt = (path) => {
    c.save(); path(); c.clip();
    c.fillStyle = '#3a070a'; c.fillRect(-30, -32, 62, 76);
    blotch(c, r, -30, -30, 32, 44, 30, '#5a1014', 1.5, 5, .7);
    blotch(c, r, -30, -30, 32, 44, 24, '#1e0406', 2, 5, .8);
    blotch(c, r, -30, -10, 32, 44, 16, '#33261a', 1.5, 4, .55); // dirt
    blotch(c, r, -30, 6, 32, 44, 10, '#140203', 2, 6, .7); // wet through at the foot
    speck(c, r, -30, -30, 32, 44, 60, 'rgba(0,0,0,.6)'); // moth holes
    strands(c, r, -30, -30, 32, 44, 90, 'rgba(120,30,30,.35)', 2, 1.6, 3, .4); // the nap of the felt
    c.restore();
  };
  // the left half: down the body's left side, torn ragged along its inner edge
  const left = () => { c.beginPath(); c.moveTo(-24, -21); c.lineTo(-13, -21); c.lineTo(-15, -12); c.lineTo(-12, -6); c.lineTo(-16, 2); c.lineTo(-13, 9); c.lineTo(-17, 18); c.lineTo(-14, 26); c.lineTo(-20, 30); c.quadraticCurveTo(-26, 10, -24, -21); c.closePath(); };
  // the right half, running down into the heel and the curled toe
  const right = () => { c.beginPath(); c.moveTo(12, -21); c.lineTo(25, -21); c.quadraticCurveTo(27, 6, 25, 22); c.quadraticCurveTo(28, 34, 22, 38); c.quadraticCurveTo(17, 41, 13, 36); c.lineTo(15, 31); c.lineTo(11, 24); c.lineTo(15, 16); c.lineTo(11, 9); c.lineTo(14, 1); c.lineTo(10, -6); c.lineTo(13, -13); c.closePath(); };
  felt(left); felt(right);
  // shade the halves round, and the torn edges darker where the wet soaked in
  c.save(); left(); c.clip(); c.beginPath(); c.rect(-30, -32, 62, 76); shade(c, -22, 2, 10, 30, .14, .6); c.restore();
  c.save(); right(); c.clip(); c.beginPath(); c.rect(-30, -32, 62, 76); shade(c, 22, 8, 12, 34, .14, .6); c.restore();
  c.strokeStyle = '#1e0305'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-13, -21); c.lineTo(-15, -12); c.lineTo(-12, -6); c.lineTo(-16, 2); c.lineTo(-13, 9); c.lineTo(-17, 18); c.lineTo(-14, 26); c.stroke();
  c.beginPath(); c.moveTo(13, -13); c.lineTo(10, -6); c.lineTo(14, 1); c.lineTo(11, 9); c.lineTo(15, 16); c.lineTo(11, 24); c.lineTo(15, 31); c.stroke();
  // loose threads where it split, and the stitching that held
  c.strokeStyle = 'rgba(150,120,90,.7)'; c.lineWidth = .4; c.beginPath();
  for (let i = 0; i < 7; i++) { const y = -14 + i * 6, x = -14 + (i & 1); c.moveTo(x, y); c.lineTo(x + 2 + r() * 2, y + 1 + r()); }
  for (let i = 0; i < 7; i++) { const y = -10 + i * 6, x = 12 + (i & 1); c.moveTo(x, y); c.lineTo(x - 2 - r() * 2, y + 1 + r()); }
  c.stroke();
  c.strokeStyle = 'rgba(190,170,130,.5)'; c.setLineDash([1, 1.4]); c.beginPath(); c.moveTo(-23, -18); c.quadraticCurveTo(-25, 8, -21, 28); c.moveTo(24, -18); c.quadraticCurveTo(26, 6, 24, 22); c.stroke(); c.setLineDash([]);
  // the cuff: a band of fur slung over the rod, matted brown with what ran down into it
  const cuff = () => { c.beginPath(); c.moveTo(-26, -28.4); c.quadraticCurveTo(0, -31, 27, -28.6); c.lineTo(26.4, -24); c.lineTo(27.4, -20.6); c.lineTo(22, -19.4); c.lineTo(19, -20.8); c.lineTo(12, -19); c.quadraticCurveTo(0, -18.6, -10, -19.4); c.lineTo(-15, -18.4); c.lineTo(-20, -20); c.lineTo(-26.4, -19.4); c.lineTo(-25.6, -24); c.closePath(); };
  c.save(); cuff(); c.clip();
  c.fillStyle = '#665c4a'; c.fillRect(-28, -32, 58, 14);
  blotch(c, r, -26, -31, 27, -19, 20, '#8c826c', 1.2, 3, .7);
  blotch(c, r, -26, -26, 27, -19, 14, '#3a2418', 1.2, 3.4, .65);
  blotch(c, r, -26, -24, 27, -19, 6, '#4a0a0e', 1, 2.6, .6);
  strands(c, r, -26, -31, 27, -19, 120, '#4e4536', 2.4, 1.6, 2.6, .5);
  cuff(); shade(c, -4, -27, 30, 8, .12, .5);
  c.restore();
  // a hole for the cord, burnt through the cuff's middle (the cord and its tell are under it, left open)
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; ell(c, -2, -22, 5.6, 3.4); c.fill(); c.restore();
  c.strokeStyle = '#2a1a12'; c.lineWidth = .8; ell(c, -2, -22, 5.6, 3.4); c.stroke();
  // a loop of ribbon to hang it by, round the rod at the right
  c.strokeStyle = '#2a3a22'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(20, -29); c.quadraticCurveTo(22, -34, 24, -29); c.stroke();
  return [l.c, OX, OY, S];
}
function dressCyst(c, e) {
  if (!alive(e)) return;
  if (!L) bake();
  const [cv, ox, oy, S] = L.stock, sw = (e.sw || 0) / 30;
  // the felt strains as it swells (the swell is the pool tell: the felt only stretches, the glow stays the sim's own)
  const k = 1 + sw * .05;
  c.save(); c.scale(k, 1 + sw * .02);
  c.drawImage(cv, -ox, -oy, cv.width / S, cv.height / S);
  c.restore();
}

// ---------------- THE LITTLE HELPER (prentice) ----------------
// The hook goes in at the crown (0, -32); the head sits about (-1, -25), the mouth (-4, -23); the feet hang at (3, 29).
function bakeCap() {
  const S = 3, OX = 12, OY = 14, l = layer(32 * S, 30 * S), c = l.x, r = seeded(812);
  c.scale(S, S); c.translate(OX, OY);
  // the cap: a long felt cone pulled down on the skull, flopped over and hanging down the back, gone black-green
  const cone = () => { c.beginPath(); c.moveTo(-6, -11); c.quadraticCurveTo(0, -17, 6, -12); c.quadraticCurveTo(12, -12, 15, -4); c.quadraticCurveTo(17, 3, 16, 9); c.lineTo(14.6, 9); c.quadraticCurveTo(14, 1, 10, -5); c.quadraticCurveTo(6, -9, 5, -8.4); c.lineTo(-6, -8.4); c.closePath(); };
  c.save(); cone(); c.clip();
  c.fillStyle = '#2a3e22'; c.fillRect(-8, -18, 26, 30);
  blotch(c, r, -8, -18, 18, 12, 14, '#3e5a30', 1.4, 3.6, .7);
  blotch(c, r, -8, -18, 18, 12, 8, '#3a0a0c', 1, 2.6, .7); // blood soaked up into it
  strands(c, r, -8, -18, 18, 12, 40, 'rgba(90,110,70,.3)', 1.6, 1.8, 3, .4);
  cone(); shade(c, 2, -10, 10, 8, .16, .6);
  c.restore();
  // the band: a strip of fur gone the colour of the meat
  c.save(); c.beginPath(); c.moveTo(-6.8, -10.6); c.quadraticCurveTo(0, -12.6, 6.4, -10.4); c.lineTo(6.6, -7.6); c.quadraticCurveTo(0, -9.4, -6.8, -7.8); c.closePath(); c.clip();
  c.fillStyle = '#948a74'; c.fillRect(-8, -14, 16, 8);
  blotch(c, r, -8, -13, 8, -7, 12, '#4a1410', 1, 2.2, .7);
  strands(c, r, -8, -13, 8, -7, 40, '#3e3428', 1.4, 1.6, 3, .4);
  c.restore();
  // where the hook went through it: a torn hole, the felt black with blood round it
  c.fillStyle = '#16090a'; ell(c, 0, -14.6, 1.8, 1.2); c.fill();
  c.fillStyle = 'rgba(70,6,10,.8)'; ell(c, .6, -13.4, 2.6, 1.4, .3); c.fill();
  // the bell on the tip, gone green, the clapper missing
  c.fillStyle = '#3e4a2a'; ell(c, 15.6, 10.6, 1.9, 1.7); c.fill();
  c.fillStyle = '#6a6a3a'; ell(c, 15.1, 10, 1, .8); c.fill();
  c.fillStyle = '#0c0d0a'; c.fillRect(14.6, 11.6, 2, .8);
  return [l.c, OX, OY, S];
}
function bakeTag() {
  const S = 3, OX = 3, OY = 1, l = layer(12 * S, 10 * S), c = l.x;
  c.scale(S, S); c.translate(OX, OY);
  c.strokeStyle = '#8a7c5e'; c.lineWidth = .4; c.beginPath(); c.moveTo(0, 0); c.lineTo(1.4, 3); c.stroke(); // the string
  c.save(); c.translate(1.6, 3); c.rotate(.35);
  c.fillStyle = '#8c7c56'; c.beginPath(); c.moveTo(0, 0); c.lineTo(5.4, 0); c.lineTo(5.4, 3.4); c.lineTo(0, 3.4); c.lineTo(-1, 1.7); c.closePath(); c.fill();
  c.fillStyle = '#5a4c34'; ell(c, .1, 1.7, .4, .4); c.fill();
  c.fillStyle = '#2a2018'; c.fillRect(1.2, .9, 3.2, .4); c.fillRect(1.2, 1.8, 2.4, .4); c.fillRect(1.2, 2.6, 2.8, .3); // the writing, too small to read
  c.fillStyle = 'rgba(80,8,12,.7)'; c.fillRect(3.8, 2.2, 1.4, 1.2);
  c.restore();
  return [l.c, OX, OY, S];
}
function dressPrentice(c, e) {
  if (!alive(e)) return;
  if (!L) bake();
  const [cv, ox, oy, S] = L.cap, [tv, tx, ty, TS] = L.tag, t = e.t || 0;
  const tel = e.st === 'tel' ? Math.min(1, e.wt / 50) : 0, jig = tel > .6 ? (hash(t * 1.7) * 2 | 0) * .5 : 0; // it shakes with the body on the tell
  c.drawImage(cv, -1 - ox + jig, -19 - oy, cv.width / S, cv.height / S);
  // the hook's shank back over the felt, so it reads driven through it
  c.fillStyle = '#2a2624'; c.fillRect(-.6 + jig, -34, 1.2, 4.6);
  c.fillStyle = '#5e5852'; c.fillRect(-.6 + jig, -34, .5, 4.6);
  // the toe tag, swinging a little off the feet
  const sw = Math.sin(t * .05) * .25;
  c.save(); c.translate(4, 28); c.rotate(sw); c.drawImage(tv, -tx, -ty, tv.width / TS, tv.height / TS); c.restore();
}

// ---------------- THE ORNAMENT MOTHER (brood) ----------------
// Glass baubles hung off the lower ribbons on ornament wire run through the meat (x -10..18, y 24..44), clear of the
// crown pit and the vent. 0 dark red, 1 old gold, 2 cracked green, 3 the one with something in it.
const BAUB = [[-11, 30, 8, 4.6, 0], [3, 34, 12, 5.4, 3], [17, 26, 8, 4.4, 1], [-2, 31, 4, 3.6, 2]]; // [x, y root, wire len, r, kind]
const BCOL = [['#4a0a10', '#8a1a20', '#c04040'], ['#4a3a14', '#8a7434', '#d0b868'], ['#14301e', '#2a5a38', '#70a080'], ['#2a1e22', '#5a4048', '#a08890']];
function bakeBauble(k) {
  const S = 4, R = 5, l = layer(14 * S, 16 * S), c = l.x, r = seeded(331 + k * 17), [d, m, h] = BCOL[k];
  c.scale(S, S); c.translate(7, 8);
  c.fillStyle = '#5a5444'; c.fillRect(-1.3, -R - 1.8, 2.6, 1.8); // the cap
  c.fillStyle = '#8a8268'; c.fillRect(-1.3, -R - 1.8, 2.6, .5);
  c.strokeStyle = '#7a7460'; c.lineWidth = .4; c.beginPath(); c.arc(0, -R - 2.2, .8, Math.PI, 0); c.stroke(); // its wire loop
  c.save(); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip();
  c.fillStyle = d; c.fillRect(-R, -R, R * 2, R * 2);
  if (k === 3) { // something curled up inside, pale, pressed to the glass
    c.fillStyle = '#b8a898'; ell(c, .4, .6, 3, 2.4, .5); c.fill(); c.fillStyle = '#8a7868'; ell(c, -1.2, -.6, 1.5, 1.3); c.fill();
    c.fillStyle = '#1a1214'; c.fillRect(-1.8, -.9, .5, .4); c.strokeStyle = '#6a5a50'; c.lineWidth = .4; c.beginPath(); c.arc(.6, .8, 1.6, .4, 2.6); c.stroke();
    c.fillStyle = 'rgba(60,40,48,.55)'; c.fillRect(-R, -R, R * 2, R * 2);
  }
  const g = c.createRadialGradient(-1.8, -2, .3, 0, 0, R * 1.1);
  g.addColorStop(0, h); g.addColorStop(.35, m); g.addColorStop(1, 'rgba(0,0,0,.85)');
  c.globalAlpha = k === 3 ? .55 : 1; c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.globalAlpha = 1;
  speck(c, r, -R, -R, R, R, 10, 'rgba(0,0,0,.5)'); // the silvering gone, flecks of grime
  blotch(c, r, -R, 0, R, R, 3, 'rgba(40,6,10,.6)', .6, 1.4, .8); // blood dried on the underside
  c.restore();
  c.fillStyle = 'rgba(255,248,236,.75)'; c.fillRect(-2.6, -2.8, 1.2, .9); // the window light
  if (k === 2) { c.strokeStyle = 'rgba(210,230,210,.7)'; c.lineWidth = .35; c.beginPath(); c.moveTo(1, -4.6); c.lineTo(.2, -1.6); c.lineTo(1.8, 0); c.lineTo(.6, 2.4); c.moveTo(.2, -1.6); c.lineTo(-1.6, -.6); c.stroke(); } // cracked
  return [l.c, 7, 8, S];
}
function bakeTinsel() {
  const S = 3, OX = 26, OY = 6, l = layer(54 * S, 20 * S), c = l.x, r = seeded(9131);
  c.scale(S, S); c.translate(OX, OY);
  // a rope of old tinsel caught over the knot, sagging, gone dull and matted with slime
  for (let i = 0; i < 300; i++) {
    const u = r(), x = -24 + u * 48, y = -2 + Math.sin(u * Math.PI) * 9 + (r() - .5) * 2.4, a = r() * TAU, len = .8 + r() * 1.8;
    c.strokeStyle = r() < .5 ? '#8a7a4a' : r() < .5 ? '#c0a860' : '#5a4a2a'; c.lineWidth = .55;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
  }
  c.fillStyle = 'rgba(88,70,48,.7)'; for (let i = 0; i < 5; i++) { const u = .15 + i * .18; c.fillRect(-24 + u * 48, Math.sin(u * Math.PI) * 9 - 1, 1, 2.6 + r() * 2); } // slime off it
  return [l.c, OX, OY, S];
}
function dressBrood(c, e) {
  if (!alive(e)) return;
  if (!L) bake();
  const t = e.t || 0, heave = e.st === 'birth' ? Math.min(1, e.bul || 0) : 0;
  const [tv, tx, ty, TS] = L.tins;
  c.save(); c.translate(10, -15); c.rotate(.22); c.scale(.66, .66); c.drawImage(tv, -tx, -ty, tv.width / TS, tv.height / TS); c.restore(); // over the back of the knot, well clear of the crown pit (-18, -4)
  c.strokeStyle = '#6e6854'; c.lineWidth = .45;
  for (let i = 0; i < BAUB.length; i++) {
    const [x, y, len, R, k] = BAUB[i], sw = Math.sin(t * .045 + i * 1.9) * (1.6 + heave * 2.4), by = y + len, bx = x + sw;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sw * .3, y + len * .5, bx, by - R - 1.6); c.stroke(); // the wire, through the meat
    c.fillStyle = '#3a0608'; c.fillRect(x - .6, y - .6, 1.2, 1.2); // where it goes in
    const [cv, ox, oy, S] = L.baub[k], sc = R / 5;
    c.save(); c.translate(bx, by); c.rotate(sw * .06); c.scale(sc, sc); c.drawImage(cv, -ox, -oy, cv.width / S, cv.height / S); c.restore();
  }
}

// ---------------- SQUID SAUCER 2000 (ufo) ----------------
// The disc spans x -56..56; its underside rim at y RIM(x). A strand of lights hangs off the rim in swags between six
// clips, about a third of the bulbs dead, one smashed; a few icicles. Bulbs sit on the swag, never over the eye (-0.7,
// 4.7), the tumours or the hatch, which are on the disc face and belly, not the rim edge.
const RIM = (x) => .5 + 8.4 * Math.sqrt(Math.max(0, 1 - (x / 56) ** 2));
// two runs, left and right of the eye and the belly hatch (x -16..12 stays bare); the strand's middle is gone
const CLIP = [-55, -38, -18, 12, 30, 46, 55], GAP = 2; // the swag from CLIP[GAP] to CLIP[GAP + 1] is the missing middle
const NB = 18, BX = new Float32Array(NB), BY = new Float32Array(NB), BA = new Float32Array(NB);
const BC = ['222,150,40', '40,150,70', '70,110,200', '220,200,150']; // no red: red on this plate is its tumours' tell
let BFILL = null, BSTATE = null;
function ufoBulbs() {
  BFILL = []; BSTATE = new Uint8Array(NB);
  for (let i = 0; i < NB; i++) {
    const half = i < NB / 2, u = ((half ? i : i - NB / 2) + .5) / (NB / 2), x = half ? -55 + u * 37 : 12 + u * 43;
    let s = 0; while (s < CLIP.length - 2 && x > CLIP[s + 1]) s++;
    const x0 = CLIP[s], x1 = CLIP[s + 1], f = (x - x0) / (x1 - x0), sag = 4 + (s & 1) * 1.5;
    BX[i] = x; BY[i] = RIM(x0) + (RIM(x1) - RIM(x0)) * f + sag * 4 * f * (1 - f) + 2.6;
    BA[i] = Math.atan2(sag * 4 * (1 - 2 * f), x1 - x0) + Math.PI / 2;
    const h = hash(i * 3.7 + 1.3);
    BSTATE[i] = i === 11 ? 2 : h < .35 ? 1 : 0; // 0 lit, 1 dead, 2 smashed
    const [r, g, b] = BC[i % BC.length].split(',').map(Number);
    BFILL.push([`rgb(${r},${g},${b})`, `rgb(${r * .32 | 0},${g * .32 | 0},${b * .32 | 0})`]);
  }
}
function dressUfo(c, e) {
  if (!alive(e)) return;
  if (!BFILL) ufoBulbs();
  const t = e.t || 0;
  // icicles off the rim
  c.fillStyle = 'rgba(190,214,228,.8)';
  for (let i = 0; i < 9; i++) { const x = -48 + i * 12 + (i & 1) * 3, y = RIM(x) - .4, l = 2 + hash(i * 5.1) * 4; c.beginPath(); c.moveTo(x - .7, y); c.lineTo(x + .7, y); c.lineTo(x, y + l); c.fill(); }
  // the wire, swag by swag
  c.strokeStyle = '#0e120f'; c.lineWidth = .9;
  c.beginPath();
  for (let s = 0; s < CLIP.length - 1; s++) {
    if (s === GAP) continue;
    const x0 = CLIP[s], x1 = CLIP[s + 1], sag = 4 + (s & 1) * 1.5, y0 = RIM(x0) + 2.6, y1 = RIM(x1) + 2.6;
    c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
  }
  { const sw = Math.sin(t * .04) * 1.5, xa = CLIP[GAP], xb = CLIP[GAP + 1], ya = RIM(xa) + 2.6, yb = RIM(xb) + 2.6; // the torn ends, hanging
    c.moveTo(xa, ya); c.quadraticCurveTo(xa + 2, ya + 4, xa + 1 + sw, ya + 8); c.moveTo(xb, yb); c.quadraticCurveTo(xb - 2, yb + 3, xb - 1 + sw, yb + 6); }
  c.stroke();
  c.fillStyle = '#4a4a44'; for (let s = 0; s < CLIP.length; s++) c.fillRect(CLIP[s] - .8, RIM(CLIP[s]) + 1.6, 1.6, 1.6); // the clips
  // the brown-out: one stretch dims every few seconds (HELL FLASHES on only; steady with them off)
  const cyc = t % 360, out = (t / 360 | 0) % 4, brown = SET.flashes && cyc < 40 ? .3 : 1;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < NB; i++) if (!BSTATE[i]) {
    const lit = ((i >> 2) % 4 === out ? brown : 1) * (.8 + .2 * Math.sin(t * .03 + i));
    glowC(c, BX[i] + Math.cos(BA[i]) * 1.8, BY[i] + Math.sin(BA[i]) * 1.8, 4 + 2 * lit, BC[i % BC.length], .35 * lit);
  }
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < NB; i++) {
    const st = BSTATE[i];
    c.save(); c.translate(BX[i], BY[i]); c.rotate(BA[i] - Math.PI / 2);
    c.fillStyle = '#1c1f1a'; c.fillRect(-.8, -1, 1.6, 1.2);
    c.fillStyle = st === 2 ? '#140c08' : BFILL[i][st ? 1 : 0];
    c.beginPath(); c.moveTo(-1.1, .2); c.quadraticCurveTo(-1.5, 2.4, 0, 3.4); c.quadraticCurveTo(1.5, 2.4, 1.1, .2); c.closePath(); c.fill();
    if (!st) { c.fillStyle = 'rgba(255,245,220,.6)'; c.fillRect(-.4, .8, .7, 1); }
    else if (st === 2) { c.strokeStyle = '#6a6a60'; c.lineWidth = .4; c.beginPath(); c.moveTo(-.8, 1); c.lineTo(.4, 2); c.lineTo(-.2, 3); c.stroke(); }
    c.restore();
  }
}

export const DRESS = { cyst: dressCyst, prentice: dressPrentice, brood: dressBrood, ufo: dressUfo };
