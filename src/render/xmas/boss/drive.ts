// @ts-nocheck
// HOLIDAY GRODIUS: THE GRAVITY DRIVE's chamber, where the crew's lights ended up.
//  - the wheel: a strand wound from gun spur to gun spur round the turning spine, sagging under gravity between them as it
//    turns, one arc torn out with its loose end hanging; most bulbs dead, a few still burning on whatever current is left
//  - the shoulder blades (the three plates the sim breaks off): rimed with frost; the crack stages still read through it
//  - a stocking caught on a vertebra, swinging as the wheel turns under it
//  - the chamber: three strands hung from the ceiling, sagging when the fight starts and pulled taut toward the Drive as it
//    is hurt and the pull aft gets stronger; the bulbs lean toward it
// Drawn after drawDrive and before the beam (render/boss.ts), so the beam line and its charge band stay on top; the eye
// (centre, r < 24) and the spur bores (r 84, where the shots leave) are never covered. Render only; no allocation.
import DL from '../../../sprites/boss/drive.json';
import { $ } from '../../../state';
import { ctx } from '../../../core';
import { ceilAt } from '../../../world';
import { layer, seeded, speck, blotch, ell } from '../paint';
import { bauble, bulb, lightsAt, setBulb, stocking, strand, wire } from './kit';

const V = DL.L.v, RAD = Math.PI / 180;
const SPUR = []; for (let i = 0; i < V.length; i++) if (V[i][3] === 1) SPUR.push(i); // the 8 gun spurs (bake.py layout)
const PLA = [Math.PI - .62, Math.PI, Math.PI + .62]; // the plates' angles at r42 (gross/drive.ts drawPlates)
const TORN = 3; // the arc whose strand is torn out
const HOOK = 13; // the vertebra the stocking is caught on
const CH = [[18, 120], [150, 118], [262, 110]]; // the chamber strands: screen x of the left anchor, span

let FR = null;
/** bake: a frost patch, rime crystals thick at the edge, thin in the middle so the plate's cracks show through */
function bakeFrost() {
  const L = layer(40, 40), c = L.x, r = seeded(4401);
  c.save(); ell(c, 20, 20, 17, 15); c.clip();
  blotch(c, r, 3, 3, 37, 37, 26, 'rgba(206,228,240,.55)', 1.5, 4, .9);
  c.globalCompositeOperation = 'destination-out'; ell(c, 20, 21, 9, 7); c.fillStyle = 'rgba(0,0,0,.75)'; c.fill(); c.globalCompositeOperation = 'source-over';
  speck(c, r, 3, 3, 37, 37, 60, 'rgba(240,250,255,.9)');
  c.strokeStyle = 'rgba(220,240,250,.6)'; c.lineWidth = .5; c.beginPath();
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, x = 20 + Math.cos(a) * 14, y = 20 + Math.sin(a) * 12; c.moveTo(x, y); c.lineTo(x + Math.cos(a + 2) * 3, y + Math.sin(a + 2) * 3); }
  c.stroke(); c.restore();
  FR = L.c;
}

/** the wheel strand, the frost, the stocking, the chamber strands. b null: the aftermath, nothing of ours left */
export function driveDress(b) {
  if (!b) return;
  const t = b.t || 0, bx = Math.round(b.x), by = Math.round(b.y), ra = b.ra || 0;
  const pull = Math.min(1, Math.max(0, 1 - b.hp / b.max) * 1.2 + (b.phase || 0) * .15); // gravity rising: 0 sagging, 1 taut
  const dying = !!b.dying;
  lightsAt(0, 0, 10); // world frame: the first ten lit bulbs light the chamber's dark
  // ---- the chamber strands: from the ceiling, pulled toward the Drive ----
  const sc = $.G ? $.G.scroll : 0;
  for (let i = 0; i < CH.length; i++) {
    const x0 = CH[i][0], x1 = x0 + CH[i][1];
    if (x1 > bx - 40 && x0 < bx + 40 && i === CH.length - 1) continue; // never across the wheel itself
    const y0 = Math.max(2, ceilAt(sc + x0) + 1), y1 = Math.max(2, ceilAt(sc + x1) + 1);
    const sag = dying ? 70 : 34 * (1 - pull) + 6 + Math.sin(t * .02 + i) * 2 * (1 - pull);
    const lean = dying ? 0 : (bx - (x0 + x1) / 2) * .22 * pull; // pulled aft, toward the wheel
    const cx = (x0 + x1) / 2 + lean, cy = (y0 + y1) / 2 + sag;
    strand(ctx, x0, y0, cx, cy, x1, y1, 7, 20 + i * 5, 1, -lean * .012 * pull, 1.6, .3, 2.4);
    if (!dying) bauble(ctx, cx * .5 + (x0 + x1) * .25, cy * .5 + (y0 + y1) * .25 + 6, 4.4, i, i === 1, -lean * .01);
  }
  if (dying) return; // the wheel comes apart bone by bone (gross/drive.ts): our strand and stocking go with it
  // ---- frost on the shoulder blades ----
  if (!FR) bakeFrost();
  for (let i = 0; i < 3; i++) {
    const p = b.plates[i];
    if (!p || p.hp <= 0) continue;
    const px = bx + Math.round(Math.cos(PLA[i]) * 42), py = by + Math.round(Math.sin(PLA[i]) * 42);
    ctx.globalAlpha = .75; ctx.drawImage(FR, px - 12, py - 11, 24, 22); ctx.globalAlpha = 1;
  }
  // ---- the wheel strand, spur to spur ----
  for (let s = 0; s < SPUR.length; s++) {
    const va = V[SPUR[s]], vb = V[SPUR[(s + 1) % SPUR.length]];
    const a0 = va[0] * RAD + ra, a1 = (vb[0] < va[0] ? vb[0] + 360 : vb[0]) * RAD + ra;
    const r0 = va[1] - 6, r1 = vb[1] - 6;
    const x0 = bx + Math.cos(a0) * r0, y0 = by + Math.sin(a0) * r0, x1 = bx + Math.cos(a1) * r1, y1 = by + Math.sin(a1) * r1;
    if (s === TORN) { // torn: the loose end hangs off the spur, a broken bulb on it, swinging
      const sw = Math.sin(t * .05) * 5;
      wire(ctx, x0, y0, x0 + sw * .5, y0 + 9, x0 + sw, y0 + 16, 1.8);
      setBulb(2.8); bulb(ctx, x0 + sw, y0 + 16, Math.PI / 2 + sw * .05, 4, 0, true);
      continue;
    }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, ma = (a0 + a1) / 2;
    // the control: pulled out past the chord (it was wound round the rim) and down by gravity
    const cx = mx + Math.cos(ma) * 6, cy = my + Math.sin(ma) * 6 + 9 * Math.max(.15, Math.sin(ma)); // over the top it can't sag in toward the eye
    strand(ctx, x0, y0, cx, cy, x1, y1, 3, s * 7 + 2, .8 + .2 * Math.sin(t * .03 + s), 0, 2, .2, 2.8, bx, by); // glass points outward: never toward the eye
    if (!(s & 1)) bauble(ctx, x0, y0 + 6, 5, s >> 1, s === 4, Math.sin(t * .04 + s) * .25); // hung off every other spur's root, well inside the bores
  }
  // ---- the stocking, caught on a vertebra, hanging straight down as the wheel turns ----
  const hv = V[HOOK], ha = hv[0] * RAD + ra, hx = bx + Math.cos(ha) * (hv[1] + 2), hy = by + Math.sin(ha) * (hv[1] + 2);
  const sw = Math.sin(t * .04) * .18 + Math.cos(ha) * .12;
  stocking(ctx, hx, hy, 24, sw);
}
