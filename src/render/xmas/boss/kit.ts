// @ts-nocheck
// HOLIDAY GRODIUS boss kit: the crew's decorations as the bosses found them. Old incandescent bulbs on dark wire (most of
// them dead, the live ones dim amber or blood red, never the enemy-fire green), glass baubles gone cloudy and cracked,
// tinsel gone grey, a pine wreath, a knitted stocking. Everything solid bakes once into offscreen layers (seeded, paint.ts);
// per frame it is drawImage, a few strokes and a glow sprite. No allocation per frame: colours are fixed strings, the
// glow sprite comes from util.ts glowSpr's cache.
// Render only: $.T, entity fields and index hashes, never an RNG stream.
import { TAU } from '../../../core';
import { glowSpr, light } from '../../util';
import { PAL, blotch, ell, layer, seeded, shade, speck, strands } from '../paint';

export const h01 = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

/** a glow sprite on any context (util.ts glow draws only on ctx) */
export function glowAt(c, x, y, r, col, a) {
  if (r <= 0 || a <= 0) return;
  const p = c.globalAlpha;
  c.globalAlpha = p * Math.min(1, a);
  c.drawImage(glowSpr(col), x - r, y - r, r * 2, r * 2);
  c.globalAlpha = p;
}

// ---------------- bulbs ----------------
// [dead glass, lit glass, glow rgb]: old C7 colours, dirty. Green and blue are only ever dead near a boss: a lit green
// point beside a boss would read as its fire (the enemy bullets are toxic green)
export const BULB = [
  ['#2b0d0b', '#c8361e', '200,50,30'],   // 0 red
  ['#2e2009', '#d6942e', '214,148,46'],  // 1 amber
  ['#0f1d13', '#2e6f3e', '46,111,62'],   // 2 green (dead only)
  ['#10162a', '#3a5aa6', '58,90,166'],   // 3 blue (dead only)
  ['#2a2721', '#d8ccb0', '216,204,176'], // 4 white
];
const LITOK = [1, 1, 0, 0, 1];
/** one bulb at (x, y) hanging along angle a (radians, the way the glass points), colour ci, lit 0..1, broken: a black stub */
export let BSC = 2.2; // bulb scale: C9s, sized to read mid-fight on a phone at the bosses' size
/** set the bulb scale for the bulb() calls that follow (strand() sets its own and puts it back) */
export function setBulb(s) { BSC = s; }
/** the world offset of the frame the bulbs are drawn in, and how many of the next lit bulbs may also punch a hole in the
 *  stage's dark (render/terrain.ts drawLighting; LIGHTS is capped at 70 a frame, so each boss spends a few) */
const KW = { x: 0, y: 0, n: 0 };
export function lightsAt(x, y, n) { KW.x = x; KW.y = y; KW.n = n; }
export function bulb(c, x, y, a, ci, lit, broken = false) {
  const B = BULB[ci % BULB.length], L = LITOK[ci % BULB.length] ? lit : 0;
  if (L > .02 && !broken) { // a warm bloom added over whatever is behind it, then a hot core: the lights cut through the dark
    const gx = x + Math.cos(a) * 3.2 * BSC, gy = y + Math.sin(a) * 3.2 * BSC, op = c.globalCompositeOperation;
    c.globalCompositeOperation = 'lighter';
    const rk = ci % BULB.length === 0 ? .55 : 1; // red blooms small: a red wash over a boss would read as its own tell glow
    glowAt(c, gx, gy, (5 + 6 * L) * BSC * .6 * rk, B[2], .55 * L * rk);
    glowAt(c, gx, gy, 2.2 * BSC, B[2], .8 * L);
    c.globalCompositeOperation = op;
    if (KW.n > 0) { KW.n--; light(KW.x + gx, KW.y + gy, 14 + 8 * BSC * L, .55 * L); }
  }
  c.save(); c.translate(x, y); c.rotate(a - Math.PI / 2); c.scale(BSC, BSC);
  c.fillStyle = '#16180f'; c.fillRect(-1, -.6, 2, 1.8); // the socket
  if (broken) { c.fillStyle = '#0c0907'; c.beginPath(); c.moveTo(-1.2, 1.2); c.lineTo(-.4, 2.8); c.lineTo(.3, 1.9); c.lineTo(1.2, 2.6); c.lineTo(1.2, 1.2); c.fill(); c.restore(); return; }
  c.fillStyle = B[0];
  c.beginPath(); c.moveTo(-1.3, 1.1); c.quadraticCurveTo(-1.9, 3.4, 0, 4.8); c.quadraticCurveTo(1.9, 3.4, 1.3, 1.1); c.closePath(); c.fill();
  if (L > .02) { c.globalAlpha *= L; c.fillStyle = B[1]; c.fill(); c.globalAlpha /= L; }
  c.fillStyle = 'rgba(255,240,220,.35)'; c.fillRect(-.9, 1.6, .6, 1.4); // the glass's highlight
  c.restore();
}

// ---------------- wire ----------------
/** a dark wire as one quadratic from (x0, y0) through control (cx, cy) to (x1, y1) */
export function wire(c, x0, y0, cx, cy, x1, y1, w = 1) {
  c.strokeStyle = '#070a07'; c.lineWidth = w * 1.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
  c.strokeStyle = 'rgba(160,170,150,.6)'; c.lineWidth = w * .55;
  c.beginPath(); c.moveTo(x0, y0 - .3); c.quadraticCurveTo(cx, cy - .3, x1, y1 - .3); c.stroke();
}
/** the point at u (0..1) along that quadratic, into out[0], out[1]; out[2] the tangent angle */
export function qAt(x0, y0, cx, cy, x1, y1, u, out) {
  const v = 1 - u;
  out[0] = v * v * x0 + 2 * v * u * cx + u * u * x1;
  out[1] = v * v * y0 + 2 * v * u * cy + u * u * y1;
  out[2] = Math.atan2(2 * v * (cy - y0) + 2 * u * (y1 - cy), 2 * v * (cx - x0) + 2 * u * (x1 - cx));
  return out;
}
const QP = [0, 0, 0];
/** a strand of n bulbs along a quadratic wire: wire, then bulbs hanging below it (gravity down, + sway; or out from (ox, oy)), seed s picks which
 *  are dead and which one is broken; lit: the live bulbs' brightness */
export function strand(c, x0, y0, cx, cy, x1, y1, n, s, lit, sway = 0, w = 1, deadK = .35, bs = 2.2, ox = null, oy = 0) {
  wire(c, x0, y0, cx, cy, x1, y1, w);
  const b0 = BSC; BSC = bs;
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n;
    qAt(x0, y0, cx, cy, x1, y1, u, QP);
    const k = h01(s * 13 + i), dead = k < deadK, broke = k > .93;
    const fl = .75 + .25 * Math.sin(i * 2.1 + s);
    const ang = ox == null ? Math.PI / 2 : Math.atan2(QP[1] - oy, QP[0] - ox); // (ox, oy): wound round a wheel, the glass points out from its centre
    bulb(c, QP[0], QP[1], ang + (h01(s + i * 7) - .5) * .9 + sway, (s + i) % BULB.length, dead ? 0 : lit * fl, broke);
  }
  BSC = b0;
}

// ---------------- tinsel ----------------
/** a hank of tinsel hanging from (x, y), len px, swaying: a few dull silver threads with a glint that travels down them */
export function tinsel(c, x, y, len, t, s, a = 1) {
  c.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const ph = t * .035 + s + k * 1.7, sw = Math.sin(ph) * (1.4 + k * .4), L = len * (.6 + .4 * h01(s * 3 + k));
    c.strokeStyle = k & 1 ? 'rgba(120,126,118,.85)' : 'rgba(158,162,150,.8)';
    c.globalAlpha *= a;
    c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x + k * .5 - 1, y); c.quadraticCurveTo(x + k * .5 - 1 + sw * .4, y + L * .5, x + k * .5 - 1 + sw, y + L); c.stroke();
    // glint: a single bright pixel riding down the thread
    const g = ((t + k * 23 + s * 41) % 90) / 90;
    if (g < .5) { c.fillStyle = 'rgba(230,234,220,.9)'; c.fillRect(x + k * .5 - 1 + sw * g * 1.2, y + L * g * 2 * .5 + L * g, 1, 1); }
    c.globalAlpha /= a;
  }
}

/** a tinsel garland along a quadratic: a thick frizz of short threads, silver gone grey and clotted, glints that crawl
 *  along it. n ticks; seed s */
export function garland(c, x0, y0, cx, cy, x1, y1, n, t, s, a = 1) {
  const p = c.globalAlpha; c.globalAlpha = p * a;
  c.lineWidth = 1.3; c.lineCap = 'round';
  for (let i = 0; i <= n * 2; i++) { // two ticks a step: a thick rope of it
    qAt(x0, y0, cx, cy, x1, y1, i / (n * 2), QP);
    const k = h01(s * 17 + i), q = QP[2] + Math.PI / 2 + (k - .5) * 2.4, L = 2.4 + k * 2.8, wv = Math.sin(t * .04 + i * .9 + s) * .5;
    c.strokeStyle = k < .3 ? 'rgba(70,74,70,.95)' : k < .8 ? 'rgba(146,150,140,.9)' : 'rgba(110,30,30,.9)'; // grey, silver, clotted
    c.beginPath(); c.moveTo(QP[0] - Math.cos(q) * L, QP[1] - Math.sin(q) * L); c.lineTo(QP[0] + Math.cos(q + wv) * L, QP[1] + Math.sin(q + wv) * L); c.stroke();
  }
  // glints: two bright points crawling along it
  for (let g = 0; g < 4; g++) {
    const u = ((t * .006 + g * .25 + s * .13) % 1);
    qAt(x0, y0, cx, cy, x1, y1, u, QP);
    if (h01(Math.floor(t / 6) + g * 31 + s) < .7) { c.fillStyle = 'rgba(240,242,232,.95)'; c.fillRect(QP[0] - 1, QP[1] - 1, 2, 2); }
  }
  c.globalAlpha = p;
}

// ---------------- baubles ----------------
// [glass, dark, cap]: glass gone cloudy. The baked sheet holds each colour whole and cracked
const BAUB = [['#5a1418', '#250608'], ['#7a6630', '#3a2e10'], ['#1c3528', '#0b1810'], ['#6a6e72', '#2e3236']];
let BS = null;
const BR = 7; // bake radius px (layer px at 3x scale: baubles are drawn ~4-6 px)
function bakeBaubles() {
  const n = BAUB.length, L = layer(n * 2 * 24, 24), c = L.x, r = seeded(7311);
  for (let i = 0; i < n * 2; i++) {
    const [g, d] = BAUB[i % n], cr = i >= n, x = i * 24 + 12, y = 13;
    c.save(); ell(c, x, y, BR, BR); c.clip();
    c.fillStyle = d; c.fillRect(x - 9, y - 9, 18, 18);
    c.fillStyle = g; ell(c, x - 1, y - 1, BR - 1, BR - 1.4); c.fill();
    blotch(c, r, x - 7, y - 7, x + 7, y + 7, 6, 'rgba(210,210,200,.25)', 1, 2.5, .6); // the bloom where the silvering went
    ell(c, x, y, BR, BR); shade(c, x, y, BR, BR, .3, .7);
    if (cr) { // cracked: a star of fractures from one impact and a shard gone, the dark inside showing
      c.strokeStyle = 'rgba(230,230,220,.6)'; c.lineWidth = .6; c.beginPath();
      for (let k = 0; k < 5; k++) { const a = k * 1.3 + r(); c.moveTo(x + 2, y - 1); c.lineTo(x + 2 + Math.cos(a) * 6, y - 1 + Math.sin(a) * 6); }
      c.stroke();
      c.fillStyle = '#050304'; c.beginPath(); c.moveTo(x + 1, y - 3); c.lineTo(x + 5, y - 2); c.lineTo(x + 3, y + 2); c.closePath(); c.fill();
    }
    c.restore();
    c.fillStyle = 'rgba(255,250,235,.7)'; c.fillRect(x - 4, y - 4, 2, 1.4); // window highlight
    c.fillStyle = PAL.giltD; c.fillRect(x - 2.4, y - 9, 4.8, 2.6); c.fillStyle = PAL.gilt; c.fillRect(x - 2.4, y - 9, 4.8, 1); // the cap
    c.strokeStyle = PAL.giltD; c.lineWidth = .7; c.beginPath(); c.arc(x, y - 10.5, 1.4, 0, TAU); c.stroke(); // the loop
  }
  BS = L.c;
}
/** a bauble of colour ci centred at (x, y), radius rad px, rotation rot; cracked shows the broken one */
export function bauble(c, x, y, rad, ci, cracked, rot = 0) {
  if (!BS) bakeBaubles();
  const i = (ci % BAUB.length) + (cracked ? BAUB.length : 0), s = rad / BR;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  c.drawImage(BS, i * 24, 0, 24, 24, -12 * s, -13 * s, 24 * s, 24 * s);
  c.restore();
}

// ---------------- wreath ----------------
let WR = null;
/** bake: a pine wreath ring, needles gone brown at one side, a bite out of it (digested), a sodden ribbon */
function bakeWreath() {
  const L = layer(60, 60), c = L.x, r = seeded(5153), x = 30, y = 30;
  c.save();
  c.beginPath(); c.arc(x, y, 22, 0, TAU); c.arc(x, y, 12, 0, TAU, true); c.clip();
  c.fillStyle = '#1a2a1a'; c.fillRect(0, 0, 60, 60);
  strands(c, r, 4, 4, 56, 56, 420, '#2a4228', 4, 0, TAU, .8);
  strands(c, r, 4, 4, 56, 56, 260, '#4a3a22', 3.5, 0, TAU, .8); // brown, dead needles
  strands(c, r, 4, 4, 56, 56, 120, '#5a6a48', 3, 0, TAU, .6);
  blotch(c, r, 4, 4, 56, 56, 9, 'rgba(90,10,14,.7)', 2, 5, .8); // soaked
  speck(c, r, 4, 4, 56, 56, 40, '#10150f', 1.4);
  c.restore();
  // the digested arc: cut it out and leave a wet, ragged edge
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.moveTo(x, y); c.arc(x, y, 26, .5, 1.6); c.closePath(); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = 'rgba(120,20,18,.8)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(x + Math.cos(.5) * 12, y + Math.sin(.5) * 12); c.lineTo(x + Math.cos(.5) * 22, y + Math.sin(.5) * 22);
  c.moveTo(x + Math.cos(1.6) * 12, y + Math.sin(1.6) * 12); c.lineTo(x + Math.cos(1.6) * 22, y + Math.sin(1.6) * 22); c.stroke();
  // the ribbon: a sodden bow at the top, wine dark
  c.fillStyle = PAL.feltD; c.beginPath(); c.moveTo(x, y - 18); c.quadraticCurveTo(x - 12, y - 28, x - 9, y - 16); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x, y - 18); c.quadraticCurveTo(x + 12, y - 27, x + 9, y - 15); c.closePath(); c.fill();
  c.fillStyle = PAL.felt; c.fillRect(x - 2.5, y - 20.5, 5, 5);
  c.fillStyle = PAL.feltD; c.beginPath(); c.moveTo(x - 1, y - 16); c.lineTo(x - 6, y - 4); c.lineTo(x - 3, y - 5); c.lineTo(x + 1, y - 15); c.fill();
  c.beginPath(); c.moveTo(x + 1, y - 16); c.lineTo(x + 5, y - 2); c.lineTo(x + 7, y - 4); c.lineTo(x + 2, y - 15); c.fill();
  WR = L.c;
}
/** the wreath centred at (x, y), d px across, turned rot */
export function wreath(c, x, y, d, rot = 0) {
  if (!WR) bakeWreath();
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  c.drawImage(WR, -d / 2, -d / 2, d, d);
  c.restore();
}

// ---------------- stocking ----------------
let ST = null;
/** bake: a hand-knitted stocking, cream cuff gone grey, the red gone to rust, a name tag stitched on and a hole worn through
 *  the heel; it is wet through and stretched long */
function bakeStocking() {
  const L = layer(40, 64), c = L.x, r = seeded(8822);
  c.save();
  c.beginPath(); c.moveTo(12, 10); c.lineTo(28, 10); c.lineTo(28, 44); c.quadraticCurveTo(30, 58, 16, 60); c.quadraticCurveTo(4, 60, 3, 54); c.quadraticCurveTo(3, 48, 12, 46); c.closePath();
  c.clip();
  c.fillStyle = '#7a2218'; c.fillRect(0, 0, 40, 64);
  for (let y = 12; y < 62; y += 3) { c.fillStyle = y % 6 ? 'rgba(0,0,0,.18)' : 'rgba(255,220,200,.06)'; c.fillRect(0, y, 40, 1); } // the knit rows
  c.fillStyle = '#cfc3a6'; for (let y = 22; y < 40; y += 8) for (let x = 13; x < 28; x += 5) c.fillRect(x, y, 2, 2); // the pattern, faded
  blotch(c, r, 2, 30, 30, 62, 8, 'rgba(30,4,6,.7)', 2, 6, .9); // soaked through at the foot
  c.fillStyle = '#0a0405'; ell(c, 22, 54, 3, 2.4); c.fill(); // the hole at the heel
  c.restore();
  c.fillStyle = '#b4aa92'; c.fillRect(10, 4, 20, 9); // the cuff
  strands(c, r, 10, 4, 30, 13, 40, '#7e786a', 2, Math.PI / 2, 1.6, .7);
  c.fillStyle = '#d2c7aa'; c.fillRect(13, 7, 14, 3); // the name tag
  c.fillStyle = '#3a2a22'; for (let i = 0; i < 6; i++) c.fillRect(14 + i * 2, 8, 1, 1); // stitched letters, too small to read
  c.strokeStyle = '#2a201a'; c.lineWidth = .8; c.beginPath(); c.moveTo(20, 4); c.lineTo(20, 0); c.stroke(); // the loop it hung by
  ST = L.c;
}
/** the stocking hung from (x, y) (its loop), h px tall, swinging by sw radians */
export function stocking(c, x, y, h, sw = 0) {
  if (!ST) bakeStocking();
  const s = h / 64;
  c.save(); c.translate(x, y); c.rotate(sw);
  c.drawImage(ST, -20 * s, 0, 40 * s, 64 * s);
  c.restore();
}

/** warm the kit's baked layers (cheap: a few small canvases) */
export function warmKit() { if (!BS) bakeBaubles(); if (!WR) bakeWreath(); if (!ST) bakeStocking(); }
