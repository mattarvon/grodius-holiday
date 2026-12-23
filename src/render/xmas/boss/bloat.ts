// @ts-nocheck
// HOLIDAY GRODIUS: THE BLOAT, wrapped like a present. Someone wrapped it, or it fed on the presents and grew into the paper:
// dark bottle-green paper printed with faded gold, a wine ribbon round it twice and a sodden bow, all of it split open
// where the crop swells through. The paper fits the leech exactly: each wound stage's own idle frame is the mask the
// sheet is cut from (baked once per stage, when the atlas is up). The tears are cut where its tells and its weak point
// are, so every glow reads as before: the crop and heart (0, -6), the fan's mouth (-28, -4), the ring's two pores
// (-25, 28) and (27, 29), the glob's neck (11, -46). Once the bars are gone the tear runs wide and the paper hangs off.
import { bakedReady, bf } from '../../gross/baked';
import { layer, seeded, blotch, speck, ell } from '../paint';
import { lightsAt, strand } from './kit';

const N = 150, O = 75; // layer size and the entity origin in it (1x: the crux atlas is pixel art at game scale)
const HOLES = [[-28, -4, 7], [-25, 28, 7], [27, 29, 7], [11, -46, 7]]; // the tell sources: never under paper
const L = [null, null, null];
/** a ragged hole: an ellipse whose rim is pushed in and out by the seeded generator */
function rag(c, r, x, y, rx, ry, n) {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, k = .78 + r() * .4;
    const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}
function bake(w) {
  const M = layer(N, N), P = layer(N, N), c = P.x, r = seeded(911 + w);
  M.x.imageSmoothingEnabled = false;
  if (!bf(M.x, 'crux', 'idle' + w, 0, O, O)) return null;
  // ---- the paper: bottle green, a faded gold print, damp and stained ----
  c.fillStyle = '#20382a'; c.fillRect(0, 0, N, N);
  for (let y = 2; y < N; y += 7) for (let x = (y / 7 & 1) * 4; x < N; x += 8) { // the print: little gold stars, faded, half rubbed off
    if (r() < .45) continue;
    c.fillStyle = r() < .3 ? '#34331f' : '#5d5230';
    c.fillRect(x, y, 1, 1); c.fillRect(x - 1, y + 1, 3, 1); c.fillRect(x, y + 2, 1, 1);
  }
  blotch(c, r, 0, 0, N, N, 22, 'rgba(8,12,9,.55)', 4, 12, .8); // damp
  blotch(c, r, 20, 90, 130, 140, 10, 'rgba(70,6,12,.75)', 4, 10, .9); // soaked through from below
  // the creases the paper took round the curve
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < 9; i++) { const x = 20 + r() * 110, y = 20 + r() * 110; c.moveTo(x, y); c.lineTo(x + (r() - .5) * 14, y + 6 + r() * 8); }
  c.stroke();
  // ---- the ribbon, twice round: wine, with its lit edge ----
  const band = (x0, y0, x1, y1) => {
    c.strokeStyle = '#4a080c'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = '#6a1418'; c.lineWidth = 2.2; c.stroke();
    c.strokeStyle = 'rgba(200,120,110,.35)'; c.lineWidth = .7; c.beginPath(); c.moveTo(x0 - 1.5, y0); c.lineTo(x1 - 1.5, y1); c.stroke();
  };
  band(O - 40, O - 44, O + 26, O + 50);
  band(O - 50, O + 16, O + 34, O - 10);
  // ---- cut to the leech's own silhouette, and take its shape: the paper is wet and clings, so its ridges and its
  //      shading come through (the sprite laid back over in soft light) ----
  c.globalCompositeOperation = 'destination-in'; c.drawImage(M.c, 0, 0);
  c.globalCompositeOperation = 'soft-light'; c.globalAlpha = .8; c.drawImage(M.c, 0, 0); c.globalAlpha = 1;
  // ---- the splits: the crop swelling through, wider once it is bared; the tells' pores torn clear ----
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
  rag(c, r, O - 2, O - 6, w ? 23 : 15, w ? 27 : 19, 22); c.fill();
  for (const h of HOLES) { rag(c, r, O + h[0], O + h[1], h[2] + (w > 1 ? 3 : 0), h[2] + (w > 1 ? 3 : 0), 10); c.fill(); }
  if (w > 1) { rag(c, r, O + 12, O + 22, 9, 6, 10); c.fill(); rag(c, r, O - 14, O - 30, 8, 7, 10); c.fill(); } // ruined: torn away in pieces
  c.globalCompositeOperation = 'source-atop';
  // the torn edge: the paper's pale back showing where it curls away from the crop
  c.strokeStyle = 'rgba(190,178,150,.8)'; c.lineWidth = 1.2;
  rag(c, r, O - 2, O - 6, (w ? 23 : 15) + 1.5, (w ? 27 : 19) + 1.5, 22); c.stroke();
  c.globalCompositeOperation = 'source-over';
  // curled flaps hanging off the split (unclipped: they peel off the body)
  c.fillStyle = '#b3a88e';
  for (let i = 0; i < (w ? 5 : 3); i++) {
    const a = -2.2 + i * .9 + r() * .3, rx = (w ? 23 : 15), ry = (w ? 27 : 19), x = O - 2 + Math.cos(a) * rx, y = O - 6 + Math.sin(a) * ry;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + .6) * 6, y + Math.sin(a + .6) * 6 + 2); c.lineTo(x + Math.cos(a - .5) * 4, y + Math.sin(a - .5) * 4 + 4); c.closePath(); c.fill();
  }
  // ---- the bow: on the upper curve, clear of the neck's pore; flattened and wet ----
  const bx = O - 14, by = O - 32;
  c.fillStyle = '#4a080c';
  c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - 11, by - 9, bx - 9, by + 2); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + 10, by - 10, bx + 9, by + 1); c.closePath(); c.fill();
  c.fillStyle = '#7e1a1c'; ell(c, bx - 5, by - 3, 3, 2, -.6); c.fill(); ell(c, bx + 5, by - 3, 3, 2, .6); c.fill();
  c.fillStyle = '#5e0c10'; c.fillRect(bx - 2, by - 2, 4, 4);
  c.fillStyle = '#3a0608'; c.beginPath(); c.moveTo(bx - 1, by + 2); c.lineTo(bx - 5, by + 13); c.lineTo(bx - 2, by + 12); c.lineTo(bx + 1, by + 3); c.fill();
  // a tag on a string: blank, the name washed off
  c.strokeStyle = '#2a201a'; c.lineWidth = .6; c.beginPath(); c.moveTo(bx + 2, by + 1); c.lineTo(bx + 7, by + 9); c.stroke();
  c.fillStyle = '#a99c7c'; c.save(); c.translate(bx + 8, by + 11); c.rotate(.5); c.fillRect(-2.5, -1.5, 5, 3.4); c.restore();
  speck(c, r, 0, 0, N, N, 30, 'rgba(0,0,0,.4)');
  return P.c;
}
export function overBloat(c, e) {
  if (e.dead || e.hp <= 0 || !bakedReady('crux')) return;
  const w = e.shielded ? 0 : e.hp < e.max * .5 ? 2 : 1;
  if (!L[w]) { L[w] = bake(w); if (!L[w]) return; }
  const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  c.globalAlpha *= .9;
  c.drawImage(L[w], -O, -O);
  c.globalAlpha /= .9;
  c.imageSmoothingEnabled = sm;
  // a strand of lights wound down the iron stake it is clamped to: between the neck's pore and the ring's right pore,
  // off the body, so no tell is under a bulb
  lightsAt(e.x, e.y, 4);
  strand(c, 21, -40, 39, -16 + Math.sin(e.t * .03) * 1.5, 36, 2, 4, 71, 1, 0, 1.6, .25, 2);
}
