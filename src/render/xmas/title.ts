// @ts-nocheck
// HOLIDAY GRODIUS title dressing (render/screens.ts drawTitle and render/titledoll.ts call in, HOLIDAY only).
//  - the lights: two strands of old incandescent bulbs sagging across the top of the screen from bolts in the hull,
//    the kind someone on the crew strung up in December and nobody took down. Warm, dirty colours; a few are dead, one
//    is cracked and black, and the circuit browns out now and then so a stretch of the strand dims and comes back.
//    No bulb flashes: with HELL FLASHES off the brown-out is held steady (ui-code.md, SET.flashes)
//  - the snow: slow flakes falling past the head, under the dim panel and the logo
//  - the nose: a red rubber nose pushed onto THE KEEPSAKE's face, scuffed, a little askew, stuck on with something
//    that has run. Drawn on the display canvas with the head (titledoll.ts drawHi), in title px x K
// Render only: $.T and index hashes, never an RNG; nothing allocated per frame (the strand is laid out once).
import { $ } from '../../state';
import { H, W, ctx } from '../../core';
import { SET } from '../../save';
import { FONT_D } from '../../core';
import { glow, txt } from '../util';
import { TITLE } from '../../titlelayout';
import { XW } from '../../holiday/words';

/** bulb colours: old glass, warm and dirty (r, g, b) */
const COLS = [[214, 40, 30], [222, 150, 40], [40, 150, 70], [70, 110, 200], [220, 200, 150]];
const h01 = (i: number) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
/** a strand: anchors (x, y) and the sag between them; bulbs every `gap` px along it */
interface Bulb { x: number; y: number; a: number; c: number[]; dead: boolean; broke: boolean; seg: number }
const STRANDS = [
  { pts: [[-6, 2], [96, 10], [196, 3], [300, 14], [404, 4], [486, 12]], sag: 9, gap: 13 }, //  across the top, clear of HOLIDAY
  { pts: [[262, 20], [330, 50], [420, 34], [486, 60]], sag: 14, gap: 12 }, //                    behind the head, so it hangs in front of it
];
let BULBS: Bulb[] = null, WIRE: number[][][] = null;
function layout() {
  BULBS = []; WIRE = [];
  let n = 0;
  STRANDS.forEach((st, si) => {
    const line: number[][] = [];
    for (let k = 0; k < st.pts.length - 1; k++) {
      const [x0, y0] = st.pts[k], [x1, y1] = st.pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0), m = Math.max(2, Math.round(len / 4));
      for (let j = 0; j <= m; j++) { const u = j / m; line.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + st.sag * 4 * u * (1 - u)]); }
    }
    WIRE.push(line);
    let acc = 0;
    for (let j = 1; j < line.length; j++) {
      const [ax, ay] = line[j - 1], [bx, by] = line[j];
      acc += Math.hypot(bx - ax, by - ay);
      if (acc < st.gap) continue;
      acc = 0; n++;
      const ang = Math.atan2(by - ay, bx - ax) + Math.PI / 2 + (h01(n) - .5) * .5;
      BULBS.push({ x: bx, y: by, a: ang, c: COLS[n % COLS.length], dead: h01(n * 3) < .1, broke: n === 9, seg: si * 10 + Math.floor(bx / 90) });
    }
  });
}

/** under the dim panel: snow over the head and the dark */
export function drawXmasTitleBack() {
  const t = $.T;
  ctx.fillStyle = 'rgba(220,232,240,.75)';
  for (let i = 0; i < 110; i++) {
    const sp = .25 + h01(i) * .45, x = (h01(i * 7) * (W + 40) + Math.sin(t * .01 + i) * 8 - 20 + W) % W, y = (h01(i * 13) * H + t * sp) % H;
    const s = h01(i * 5) < .2 ? 2 : 1;
    ctx.globalAlpha = .35 + .5 * h01(i * 11);
    ctx.fillRect(x | 0, y | 0, s, s);
  }
  ctx.globalAlpha = 1;
}

/** over the logo: the strands and their light; the HOLIDAY over GRODIUS */
export function drawXmasTitleFront() {
  if (!BULBS) layout();
  const t = $.T;
  // the wire: dark, a little slack
  ctx.strokeStyle = '#0d1410'; ctx.lineWidth = 1.2;
  for (const line of WIRE) { ctx.beginPath(); ctx.moveTo(line[0][0], line[0][1]); for (let j = 1; j < line.length; j++) ctx.lineTo(line[j][0], line[j][1]); ctx.stroke(); }
  // the brown-out: one stretch of the circuit sags to a glimmer every few seconds; steady with HELL FLASHES off
  const cyc = t % 420, outSeg = Math.floor(t / 420) % 6, brown = SET.flashes && cyc < 50 ? (cyc < 8 || (cyc > 20 && cyc < 26) ? .15 : .45) : 1;
  for (let i = 0; i < BULBS.length; i++) {
    const b = BULBS[i], dim = b.seg % 6 === outSeg ? brown : 1, lit = b.dead || b.broke ? 0 : dim * (.82 + .18 * Math.sin(t * .03 + i));
    const bx = b.x + Math.cos(b.a) * 3, by = b.y + Math.sin(b.a) * 3, [r, g, bl] = b.c;
    if (lit > 0) { ctx.globalCompositeOperation = 'lighter'; glow(bx, by, 7 + 3 * lit, `${r},${g},${bl}`, .3 * lit); ctx.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.translate(bx, by); ctx.rotate(b.a - Math.PI / 2);
    ctx.fillStyle = '#1c1f1a'; ctx.fillRect(-1.2, -3.6, 2.4, 2); // the socket
    ctx.fillStyle = b.broke ? '#140c08' : `rgb(${r * (.3 + .7 * lit) | 0},${g * (.3 + .7 * lit) | 0},${bl * (.3 + .7 * lit) | 0})`;
    ctx.beginPath(); ctx.moveTo(-1.6, -1.6); ctx.quadraticCurveTo(-2.2, 2, 0, 3.6); ctx.quadraticCurveTo(2.2, 2, 1.6, -1.6); ctx.closePath(); ctx.fill();
    if (b.broke) { ctx.strokeStyle = '#6a6a60'; ctx.lineWidth = .5; ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(.4, 1.4); ctx.lineTo(-.2, 2.6); ctx.stroke(); }
    else if (lit > .5) { ctx.fillStyle = `rgba(255,245,220,${.5 * lit})`; ctx.fillRect(-.6, -.6, 1, 1.6); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** the word over the logo (screens.ts, just before GRODIUS is drawn) */
export function drawXmasLogo(gx: number) {
  const x = TITLE.logo.x + 4 + gx, y = TITLE.logo.y - 6;
  txt(XW.logoPre, x + 1, y + 1, '#0a0203', 'left', 20, FONT_D);
  txt(XW.logoPre, x, y, '#cfc3a6', 'left', 20, FONT_D);
}

// the nose's place on the head, in title px from its origin (between the eyes; tools/prep_keepsake_title.py)
const NOSE = { x: 6.5, y: 23.5, r: 14.5 }; // on her own nose, big enough to read as a clown's from across the room (Matt, 2026-12-26)
/** the red nose on THE KEEPSAKE's face, on the display canvas D at the head's origin (X, Y), K device px per title px */
export function drawXmasNose(D: CanvasRenderingContext2D, X: number, Y: number, K: number) {
  const x = X + NOSE.x * K, y = Y + NOSE.y * K, r = NOSE.r * K;
  D.save();
  // what it was stuck on with, run down over the lip
  D.fillStyle = 'rgba(70,6,10,.85)'; D.beginPath(); D.moveTo(x - r * .25, y + r * .6); D.lineTo(x - r * .1, y + r * 1.5); D.lineTo(x + r * .1, y + r * .6); D.fill();
  D.beginPath(); D.ellipse(x - r * .02, y + r * 1.5, r * .1, r * .13, 0, 0, Math.PI * 2); D.fill();
  // the shadow it casts on the vinyl
  D.fillStyle = 'rgba(30,10,8,.45)'; D.beginPath(); D.ellipse(x + r * .1, y + r * .16, r * 1.02, r * .98, .3, 0, Math.PI * 2); D.fill();
  // the nose: red rubber gone dull, a scuff across it, the shine low and small
  const g = D.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  g.addColorStop(0, '#d8463a'); g.addColorStop(.55, '#a3161a'); g.addColorStop(1, '#4e0709');
  D.fillStyle = g; D.beginPath(); D.ellipse(x, y, r, r * .94, -.25, 0, Math.PI * 2); D.fill();
  D.strokeStyle = 'rgba(60,20,16,.6)'; D.lineWidth = Math.max(1, K * .5);
  D.beginPath(); D.moveTo(x - r * .5, y + r * .1); D.quadraticCurveTo(x, y - r * .05, x + r * .45, y + r * .3); D.stroke();
  D.fillStyle = 'rgba(255,225,215,.55)'; D.beginPath(); D.ellipse(x - r * .4, y - r * .45, r * .22, r * .12, -.5, 0, Math.PI * 2); D.fill();
  D.restore();
}
