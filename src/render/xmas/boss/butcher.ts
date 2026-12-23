// @ts-nocheck
// HOLIDAY GRODIUS: THE BURNING BUTCHER, dressed as the Christmas joint. The half carcass is trussed in butcher's twine like a
// roast (the twine cut to the carcass's own silhouette, each wound stage's idle frame the mask), a sprig of pine and dark
// berries tucked under the top string, and a strand of lights wound round both of the chains it hangs from, up into the
// dark. When the chain snaps (the sim's e.cut) that strand hangs loose with it.
// Clear of the tells: the spit bore (-6, -36), the hook hole (10, -8) and the cleaver pivot (-10, -10) keep their glows;
// the twine stops short of them. Drawn under the hit flash; the meat hooks' tell lines (meatTell) are left alone.
import { $ } from '../../../state';
import { ceilAt } from '../../../world';
import { bakedReady, bf, woundStage } from '../../gross/baked';
import { layer, seeded, ell } from '../paint';
import { bauble, lightsAt, strand } from './kit';

const N = 120, O = 60;
const CLEAR = [[-6, -36, 8], [10, -8, 7], [-10, -10, 8]]; // tell sources: no twine over them
const stage = (e) => { const w = woundStage(e); return w === 0 ? 0 : !e.cut ? 1 : w === 1 ? 2 : 3; };
const L = [null, null, null, null];
function bake(w) {
  const M = layer(N, N), P = layer(N, N), c = P.x, r = seeded(377 + w);
  M.x.imageSmoothingEnabled = false;
  if (!bf(M.x, 'butcher', 'idle' + w, 0, O, O)) return null;
  // ---- the twine: five turns round the joint, pulled tight so the meat bulges between them ----
  for (let i = 0; i < 5; i++) {
    const y = O - 24 + i * 15 + (r() - .5) * 2, tilt = (r() - .5) * 6;
    c.strokeStyle = 'rgba(40,12,10,.6)'; c.lineWidth = 2.4; // the bite it makes in the meat
    c.beginPath(); c.moveTo(O - 30, y - tilt + 1); c.quadraticCurveTo(O, y + 5.5, O + 30, y + tilt + 1); c.stroke();
    c.strokeStyle = i === 4 && w >= 2 ? '#6a2018' : '#9c8662'; c.lineWidth = 1.1; // the string, blood-soaked low down once the bowel is out
    c.beginPath(); c.moveTo(O - 30, y - tilt); c.quadraticCurveTo(O, y + 4.5, O + 30, y + tilt); c.stroke();
    c.fillStyle = 'rgba(70,10,12,.7)'; for (let k = 0; k < 4; k++) c.fillRect(O - 20 + r() * 40, y + r() * 2, 1, 1); // soaked spots
  }
  // ---- only on the carcass, and never on a tell ----
  c.globalCompositeOperation = 'destination-in'; c.drawImage(M.c, 0, 0);
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
  for (const h of CLEAR) { ell(c, O + h[0], O + h[1], h[2], h[2]); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  // ---- the knots, on the fat side ----
  c.fillStyle = '#d2bd92'; for (let i = 0; i < 5; i++) c.fillRect(O + 14, O - 25 + i * 15, 2, 2);
  // ---- the sprig: pine needles and three dark berries, pushed under the top string ----
  const sx = O + 6, sy = O - 24;
  c.strokeStyle = '#1e3320'; c.lineWidth = .8; c.beginPath();
  for (let k = 0; k < 9; k++) { const a = -2.4 + k * .35; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * (5 + r() * 2), sy + Math.sin(a) * (5 + r() * 2)); }
  c.stroke();
  c.strokeStyle = '#3d5a36'; c.lineWidth = .5; c.beginPath();
  for (let k = 0; k < 6; k++) { const a = -2.2 + k * .4; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * 4, sy + Math.sin(a) * 4); }
  c.stroke();
  c.fillStyle = '#4a0a10'; ell(c, sx - 1, sy + 1, 1.4, 1.4); c.fill(); ell(c, sx + 1.4, sy + 1.6, 1.3, 1.3); c.fill(); ell(c, sx + .2, sy + 3, 1.2, 1.2); c.fill();
  c.fillStyle = 'rgba(255,200,190,.6)'; c.fillRect(sx - 1.4, sy + .4, .8, .8);
  return P.c;
}
export function overButcher(c, e) {
  if (e.dead || e.hp <= 0 || !bakedReady('butcher')) return;
  const w = stage(e), t = e.t;
  lightsAt(e.x, e.y, 5);
  // ---- the lights wound round the chains, in the chains' own geometry (render/enemies.ts drawEnemy) ----
  const cy = Math.max(-8, ceilAt(e.x + ($.G ? $.G.scroll : 0))) - e.y;
  const lx1 = -14 - (e.cut ? 0 : 6);
  // the strands start 14 px up the chains: no lit bulb sits by the spit bore (-6, -36), whose glow is the spit's tell
  const k0 = Math.min(.5, 14 / Math.max(20, -30 - cy)), ly0 = -30 + (cy + 30) * k0;
  strand(c, -14 + (lx1 + 14) * k0, ly0, -13 + Math.sin(t * .05) * 2, (cy + ly0) / 2, lx1, cy, 6, 41, 1, 0, 1.5, .25, 2);
  bauble(c, -18, ly0 - 8 + Math.sin(t * .05) * 1.5, 4.2, 1, false, Math.sin(t * .05) * .2);
  if (!e.cut) { strand(c, 14 + 6 * k0, ly0, 19 + Math.sin(t * .05 + 1) * 2, (cy + ly0) / 2, 20, cy, 6, 47, 1, 0, 1.5, .25, 2); bauble(c, 18, ly0 - 8 + Math.sin(t * .05 + 1) * 1.5, 4.2, 3, true, Math.sin(t * .05 + 1) * .2); }
  else { // snapped: the strand comes down with the chain end and hangs, swinging
    const sw = Math.sin($.T * .1) * 4;
    strand(c, 14, -30, 24, -10 + sw, 30, 8 + sw, 4, 47, .7, 0, 1.5, .35, 2);
  }
  // ---- the trussing ----
  if (!L[w]) { L[w] = bake(w); if (!L[w]) return; }
  const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  c.drawImage(L[w], -O, -O);
  c.imageSmoothingEnabled = sm;
}
