// @ts-nocheck
// HOLIDAY GRODIUS stage dressing: the MERIDIAN crew's Christmas, seven years gone bad. The decorations they put up are
// still where they left them, and the ship grew round them. hud.ts drawWorld calls the four hooks, HOLIDAY only:
//   xmasBack     after drawBG: things in the far layers. The station skyline strung with lights, a snapped strand and
//                cracked baubles tumbling in orbit, paper pennants, wreaths and stockings in the corridors, the Drive's
//                hanging spine wound with lights, stockings over the Furnace's mouths, a strand drowned in each Digestion
//                vat, tinsel wound in the Sinus's mucus ropes, a tree frozen in the Cryovault's ice
//   xmasTerrain  after drawTerrain + drawDecor: the walls. Strands sagging from the ceiling, lights lying in the snow on
//                the hull, snow caps and frost on the floors, icicles off cold ceilings, baubles grown into the walls
//   xmasFront    before the lighting pass: the snowfall (ice crystals in orbit, frost in the corridors, flakes that melt
//                before they reach the Furnace's floor or the Digestion vats), light and sparse
//   xmasLit      after the lighting pass: the bulbs' glow over the dark
// Rules kept (engine-code.md, sim-determinism.md): render only, no RNG (hash() of world slot indices and $.T), nothing
// allocated per frame (sprites bake once on first use; the flakes are one Float32Array). Flicker and the circuit's
// brown-outs only with HELL FLASHES on; off, a flickering bulb is held dim. Everything world-anchored scrolls with the
// terrain or its own parallax layer. Nothing sits in front of a bullet (they draw after postFX), and nothing collides.
import { $ } from '../../state';
import { FONT_H, PH, TAU, W, ctx, hash } from '../../core';
import { SET } from '../../save';
import { AMT, LIGHTS, ceilAt, floorAt } from '../../world';
import { biomeK } from '../../biomes';
import { innerBand, layout } from '../../layout';
import { SPACE } from '../../sigs';
import { DERE } from '../../textures';
import { LW, rng } from '../biomeart';
import { glow, light } from '../util';
import { PAL, blotch, ell, layer, seeded, shade, speck, strands } from './paint';

// ---------------- the scene this frame ----------------
/** which stage this frame reads as (the dominant one) and its weight; refreshed by xmasBack, the first hook each frame */
const S = { sc: 0, T: 0, b: null, bk: 0, corr: 0, core: 0, sp: 0, hull: 0, inner: 0, kind: 'space', k: 1, ok: false };
function scene() {
  const G = $.G;
  S.ok = !!(G && $.state !== 'title');
  if (!S.ok) return;
  S.sc = G.scroll; S.T = $.T;
  const m = S.sc + W / 2, bb = biomeK(m);
  S.b = bb[0]; S.bk = bb[1];
  S.corr = AMT.corr(m); S.core = AMT.core(m); S.sp = AMT.space(S.sc); S.hull = AMT.hull(S.sc + W);
  S.inner = AMT.corr(S.sc) > 0 ? innerBand(S.sc) : 0;
  if (S.b && S.bk > .5) { S.kind = S.b; S.k = S.bk; }
  else if (S.core > .5) { S.kind = 'core'; S.k = S.core; }
  else if (S.corr > .5) { S.kind = 'corr'; S.k = S.corr; }
  else if (S.hull > .3) { S.kind = 'hull'; S.k = 1; }
  else { S.kind = 'space'; S.k = 1; }
}
/** the frost on the glass per stage (0: none) */
const FROST_A = { space: .8, hull: .8, corr: .55, core: 0, ice: .9, acid: 0, fire: 0, snot: 0 };
const COLD = { space: 1, hull: 1, corr: 1, core: 0, ice: 0, acid: 0, fire: 0, snot: 0 }; // snow caps, frost and icicles on the terrain

// ---------------- bulbs ----------------
// old incandescent glass, warm and dirty (the title's strand, render/xmas/title.ts): oxblood, amber, bottle green,
// cold blue, nicotine white, and a frosted blue-white for the Cryovault
const BULB = [[196, 44, 32], [214, 138, 44], [50, 136, 64], [64, 102, 188], [212, 194, 148], [168, 206, 232]];
const B_RGB = BULB.map((c) => c.join(','));
const B_LIT = BULB.map(([r, g, b]) => `rgb(${r},${g},${b})`);
const B_MID = BULB.map(([r, g, b]) => `rgb(${r * .55 | 0},${g * .55 | 0},${b * .55 | 0})`);
const B_DEAD = BULB.map(([r, g, b]) => `rgb(${18 + r * .12 | 0},${16 + g * .12 | 0},${16 + b * .12 | 0})`);
const B_HI = BULB.map(([r, g, b]) => `rgb(${Math.min(255, r + 70)},${Math.min(255, g + 70)},${Math.min(255, b + 70)})`);
/** each stage's strand colours (indices into BULB) */
const PALS = { space: [0, 1, 2, 3, 4], hull: [0, 1, 2, 3, 4], corr: [0, 1, 2, 3, 4, 1], core: [0, 0, 1, 4, 0], ice: [5, 3, 4, 5, 3, 0], acid: [2, 4, 1, 2, 3], fire: [1, 0, 4, 1, 0], snot: [1, 4, 0, 4, 2] };
const WIRE = '#0d0b09';
/** bulb id's brightness this frame: 0 dead, 1 lit, between for a failing one (flicker only with HELL FLASHES on) */
function bstate(id) {
  const h = hash(id * .917 + .13);
  if (h < .22) return 0;
  if (h < .3) return SET.flashes ? (hash(id * 1.7 + Math.floor(S.T / (4 + (id % 5) * 3))) > .45 ? 1 : 0) : .45;
  return 1;
}
/** a strand's brown-out: now and then the whole circuit sags (held steady with HELL FLASHES off) */
const brown = (id) => (SET.flashes && ((S.T + (id * 97) % 600) % 600) < 34 ? .3 : 1);
/** one bulb hanging at (x, y): a socket on the wire and two pixels of glass under it */
function drawBulb(x, y, c, on, up) {
  const xi = Math.round(x), yi = Math.round(y);
  ctx.fillStyle = '#1b1713';
  ctx.fillRect(xi, up ? yi - 1 : yi, 2, 1);
  ctx.fillStyle = on > .7 ? B_LIT[c] : on > .05 ? B_MID[c] : B_DEAD[c];
  ctx.fillRect(xi, up ? yi - 3 : yi + 1, 2, 2);
  if (on > .7) { ctx.fillStyle = B_HI[c]; ctx.fillRect(xi, up ? yi - 3 : yi + 1, 1, 1); }
}
/** a strand from (x0, y0) to (x1, y1) through control (cx, cy), bulbs every ~8 px. mode 0 draws, 1 glows, 2 lights the dark */
function strand(mode, x0, y0, cx, cy, x1, y1, id, pal, ends, a) {
  if (mode === 0) {
    ctx.strokeStyle = WIRE; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
    ctx.fillStyle = '#2b2722'; // the cleats it was screwed up with
    if (ends & 1) ctx.fillRect(Math.round(x0) - 1, Math.round(y0) - 1, 3, 2);
    if (ends & 2) ctx.fillRect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 2);
  }
  const len = Math.abs(x1 - x0) + Math.abs(cy - y0) + Math.abs(cy - y1), m = Math.max(2, Math.round(len / 8)), bo = brown(id);
  for (let j = 1; j < m; j++) {
    const u = j / m, v = 1 - u, x = v * v * x0 + 2 * u * v * cx + u * u * x1, y = v * v * y0 + 2 * u * v * cy + u * u * y1;
    if (x < -4 || x > W + 4) continue;
    const bid = id + j, c = pal[(hash(bid * 1.31 + .7) * pal.length) | 0], on = bstate(bid) * bo;
    if (mode === 0) drawBulb(x, y, c, on, false);
    else if (mode === 1) { if (on > .05) glow(x + 1, y + 2, 6.5, B_RGB[c], .55 * on * a); }
    else if (on > .5 && j % 3 === 1 && LIGHTS.length < 46) light(x, y + 2, 18, .4 * a);
  }
}

// ---------------- ceiling strands: sagging from cleats along every ceiling, some snapped and dangling ----------------
const SP_C = 92;
function ceilStrands(mode) {
  const sc = S.sc, pal = PALS[S.kind] || PALS.space, a = S.kind === 'space' || S.kind === 'hull' ? 1 : S.k;
  for (let n = Math.floor((sc - 140) / SP_C), n1 = Math.floor((sc + W + 40) / SP_C); n <= n1; n++) {
    if (hash(n * 3.31 + .5) > .82) continue;
    const ax = n * SP_C + hash(n * 1.7) * 26, bx = (n + 1) * SP_C + hash((n + 1) * 1.7) * 26, ya = ceilAt(ax), yb = ceilAt(bx);
    if (ya < 6 || yb < 6 || ya > PH * .55 || yb > PH * .55) continue;
    if (floorAt((ax + bx) / 2) - Math.max(ya, yb) < 72) continue; // a tight squeeze stays clear
    const sx = ax - sc, ex = bx - sc, id = n * 61 + 7;
    if (hash(n * 5.13 + .3) < .14) { // snapped: one end hangs, swaying
      const L = 16 + hash(n * 2.9) * 18, dx = Math.sin(S.T * .021 + n) * 4 + 3;
      strand(mode, sx, ya + 1, sx + 2, ya + L * .55, sx + dx, ya + L, id, pal, 1, a);
      if (mode === 0) { ctx.fillStyle = '#6a5a40'; ctx.fillRect(Math.round(sx + dx), Math.round(ya + L), 1, 2); } // frayed copper
    } else {
      const sag = 7 + hash(n * 4.7) * 9;
      strand(mode, sx, ya + 1, (sx + ex) / 2, (ya + yb) / 2 + sag * 2, ex, yb + 1, id, pal, 3, a);
    }
  }
}

// ---------------- strands lying in the snow on the hull and the floors ----------------
const SP_F = 150;
function floorStrands(mode) {
  if (!(S.kind === 'hull' || S.kind === 'space' || S.kind === 'ice' || S.kind === 'corr')) return;
  const sc = S.sc, pal = PALS[S.kind];
  for (let n = Math.floor((sc - 160) / SP_F), n1 = Math.floor((sc + W) / SP_F); n <= n1; n++) {
    if (hash(n * 7.71 + .2) > .5) continue;
    const x0 = n * SP_F + hash(n * 1.13) * 40, L = 50 + hash(n * 2.31) * 70, id = n * 53 + 3001;
    if (mode === 0) { ctx.strokeStyle = WIRE; ctx.lineWidth = 1; ctx.beginPath(); }
    let started = false;
    for (let wx = x0, j = 0; wx < x0 + L; wx += 7, j++) {
      const f = floorAt(wx), x = wx - sc;
      if (f > PH - 2 || x < -8 || x > W + 8) { started = false; continue; }
      const y = f - 1 + Math.sin(wx * .4 + n) * .6;
      if (mode === 0) { started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true; continue; }
    }
    if (mode === 0) ctx.stroke();
    const bo = brown(id);
    for (let wx = x0 + 3, j = 0; wx < x0 + L; wx += 7, j++) {
      const f = floorAt(wx), x = wx - sc;
      if (f > PH - 2 || x < -4 || x > W + 4) continue;
      const bid = id + j, c = pal[(hash(bid * 1.31 + .7) * pal.length) | 0], on = bstate(bid) * bo;
      if (mode === 0) drawBulb(x, f - 1, c, on, true);
      else if (mode === 1) { if (on > .05) glow(x + 1, f - 3, 5, B_RGB[c], .4 * on); }
      else if (on > .5 && j % 3 === 0 && LIGHTS.length < 46) light(x, f - 3, 16, .35);
    }
  }
}

// ---------------- snow caps, frost and icicles ----------------
const SNOW = { fill: 'rgba(214,226,232,.92)', edge: 'rgba(240,248,252,.9)', frost: 'rgba(176,206,226,.55)', frostE: 'rgba(214,232,244,.6)', ice: 'rgba(200,226,242,.62)', ceil: 'rgba(190,220,240,.38)', dirt: '#5d524b', blood: '#5a1418' };
const drift = (wx, th) => th * (.55 + .35 * Math.sin(wx * .047) + .5 * Math.max(0, Math.sin(wx * .0131 + 1.7)));
function snowCap(th, fill, edge) {
  const sc = S.sc;
  ctx.fillStyle = fill; ctx.beginPath();
  for (let x = -6; x <= W + 6; x += 3) { const wx = sc + x, f = floorAt(wx); x === -6 ? ctx.moveTo(x, f - drift(wx, th)) : ctx.lineTo(x, f - drift(wx, th)); }
  for (let x = W + 6; x >= -6; x -= 3) ctx.lineTo(x, floorAt(sc + x) + 1.5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = -6; x <= W + 6; x += 3) { const wx = sc + x, f = floorAt(wx); x === -6 ? ctx.moveTo(x, f - drift(wx, th)) : ctx.lineTo(x, f - drift(wx, th)); }
  ctx.stroke();
  // grit and old blood trodden into it
  for (let n = Math.floor(sc / 11), n1 = Math.floor((sc + W) / 11); n <= n1; n++) {
    const h = hash(n * 2.77 + .9); if (h > .3) continue;
    const wx = n * 11 + h * 9, f = floorAt(wx); if (f > PH - 1) continue;
    ctx.fillStyle = h < .08 ? SNOW.blood : SNOW.dirt;
    ctx.fillRect(Math.round(wx - sc), Math.round(f - drift(wx, th) * .5), h < .15 ? 2 : 1, 1);
  }
}
function icicles(k) {
  const sc = S.sc;
  ctx.strokeStyle = SNOW.ceil; ctx.lineWidth = 1; ctx.beginPath();
  let on = false;
  for (let x = -6; x <= W + 6; x += 4) { const y = ceilAt(sc + x); if (y < 2) { on = false; continue; } on ? ctx.lineTo(x, y + .5) : ctx.moveTo(x, y + .5); on = true; }
  ctx.stroke();
  ctx.fillStyle = SNOW.ice; ctx.beginPath();
  for (let n = Math.floor((sc - 8) / 6), n1 = Math.floor((sc + W + 8) / 6); n <= n1; n++) {
    const h = hash(n * .773 + .21); if (h > .4) continue;
    const wx = n * 6 + h * 4, y = ceilAt(wx); if (y < 3 || y > PH * .6) continue;
    const x = wx - sc, l = (2 + hash(n * 1.93) * 8) * k;
    ctx.moveTo(x - 1.6, y - 1); ctx.lineTo(x + 1.6, y - 1); ctx.lineTo(x + .2, y + l); ctx.closePath();
  }
  ctx.fill();
}

// ---------------- sprites (baked once) ----------------
const SPR = {};
/** glass baubles: oxblood, bottle green, cold blue, tarnished gold; v 1 has a shard out of it, v 2 is etched (acid) */
const BAUB_COL = [['#5e1216', '#2c0709'], ['#1c4428', '#0b1d10'], ['#1e3866', '#0c1730'], ['#6e5822', '#33280c']];
function bauble(c, v) {
  const key = 'b' + c + v;
  if (SPR[key]) return SPR[key];
  const L = layer(14, 15), x = L.x, r = seeded(31 + c * 7 + v * 101), [col, dk] = BAUB_COL[c];
  x.imageSmoothingEnabled = false;
  ell(x, 7, 8.5, 5.4, 5.4); x.fillStyle = dk; x.fill();
  ell(x, 6.6, 8, 4.6, 4.6); x.fillStyle = col; x.fill();
  ell(x, 7, 8.5, 5.4, 5.4); shade(x, 7, 8.5, 5.4, 5.4, .3, .65);
  x.fillStyle = 'rgba(232,240,244,.85)'; x.fillRect(4, 5, 2, 1); x.fillRect(4, 6, 1, 1); // the window it last reflected
  x.fillStyle = 'rgba(150,190,220,.35)'; x.fillRect(9, 11, 2, 1);
  x.fillStyle = PAL.giltD; x.fillRect(5, 2, 4, 2); x.fillStyle = PAL.gilt; x.fillRect(5, 2, 4, 1); // cap
  x.strokeStyle = PAL.giltD; x.lineWidth = .8; x.beginPath(); x.arc(7, 1.4, 1.2, Math.PI, TAU); x.stroke(); // loop
  x.strokeStyle = 'rgba(10,6,6,.8)'; x.lineWidth = .6; x.beginPath(); x.moveTo(8, 4.6); x.lineTo(9.4, 7.6); x.lineTo(8.6, 9.8); x.stroke(); // crack
  if (v === 1) { x.fillStyle = '#060404'; x.beginPath(); x.moveTo(9, 9); x.lineTo(12.2, 8.4); x.lineTo(11.6, 12); x.lineTo(9.6, 12.6); x.closePath(); x.fill(); x.fillStyle = 'rgba(220,230,236,.6)'; x.fillRect(9, 9, 1, 1); }
  if (v === 2) { for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(4,10,8,.9)'; ell(x, 3 + r() * 8, 5 + r() * 8, .6 + r() * 1.1, .6 + r() * 1.1); x.fill(); } x.fillStyle = 'rgba(80,220,180,.35)'; x.fillRect(3, 12, 8, 1); }
  return (SPR[key] = L.c);
}
/** a stocking: wet felt, a cuff gone the colour of old teeth, a darned heel; hung by its loop at (0, 0) */
function stocking(v) {
  const key = 's' + v;
  if (SPR[key]) return SPR[key];
  const L = layer(9, 14), x = L.x, felt = [PAL.felt, '#2b3a26', '#3b2c22'][v % 3];
  x.fillStyle = '#1a1310'; x.fillRect(4, 0, 1, 2); // the loop
  x.fillStyle = felt; x.fillRect(2, 3, 5, 7); x.fillRect(0, 8, 6, 4); x.fillRect(1, 12, 4, 1);
  x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(5, 4, 2, 6); x.fillRect(0, 11, 5, 2);
  x.fillStyle = '#9a8f78'; x.fillRect(1, 1, 7, 3); x.fillStyle = '#6e6553'; x.fillRect(1, 3, 7, 1); // cuff
  x.fillStyle = '#5b5141'; x.fillRect(2 + v % 3, 2, 3, 1); // the name, worn to a smudge
  x.fillStyle = '#1b1210'; x.fillRect(5, 9, 2, 2); // darned heel
  if (v % 2) { x.fillStyle = '#0b0605'; x.fillRect(1, 9, 1, 1); } // moth hole
  return (SPR[key] = L.c);
}
/** a wreath: a ring of dead needles, a few brown, a bow gone to the colour of a scab, two blown bulbs */
function wreath() {
  if (SPR.wr) return SPR.wr;
  const L = layer(22, 24), x = L.x, r = seeded(707);
  x.save(); x.beginPath(); x.arc(11, 11, 9.5, 0, TAU); x.arc(11, 11, 4.6, 0, TAU, true); x.clip('evenodd');
  x.fillStyle = '#16210f'; x.fillRect(0, 0, 22, 22);
  blotch(x, r, 1, 1, 21, 21, 10, '#3b2a14', 1.2, 2.6, .8);
  strands(x, r, 1, 1, 21, 21, 90, '#2a3a1a', 2.2, 0, TAU, .6);
  strands(x, r, 1, 1, 21, 21, 40, '#4a3a1e', 2, 0, TAU, .5);
  x.restore();
  x.fillStyle = '#4a0c10'; x.fillRect(9, 17, 4, 3); x.fillRect(6, 18, 3, 2); x.fillRect(13, 18, 3, 2); x.fillRect(8, 20, 2, 4); x.fillRect(12, 20, 2, 3); // bow
  x.fillStyle = '#2a0608'; x.fillRect(10, 18, 2, 1);
  x.fillStyle = '#1f1c18'; x.fillRect(4, 6, 2, 2); x.fillRect(16, 9, 2, 2); x.fillStyle = '#3a1210'; x.fillRect(15, 4, 2, 2); // dead bulbs, one berry cluster
  x.fillStyle = '#2b2722'; x.fillRect(10, 0, 2, 2); // its hook
  return (SPR.wr = L.c);
}
/** paper pennants on a string, letters in old blood, some torn off: MERRY CHRISTMAS with gaps */
const BANNER = 'MERRY CHRISTMAS', BANNER_GONE = [3, 7, 12]; // MER Y C RISTM S
function banner() {
  if (SPR.bn) return SPR.bn;
  const n = BANNER.length, w = n * 11 + 6, L = layer(w, 26), x = L.x, r = seeded(1225);
  const yAt = (px) => 3 + 7 * 4 * (px / w) * (1 - px / w); // the string's sag
  x.strokeStyle = '#3a3226'; x.lineWidth = 1; x.beginPath(); for (let px = 0; px <= w; px += 2) px ? x.lineTo(px, yAt(px)) : x.moveTo(px, yAt(px)); x.stroke();
  x.font = `8px ${FONT_H}`; x.textAlign = 'center'; x.textBaseline = 'top';
  for (let i = 0; i < n; i++) {
    const ch = BANNER[i], px = 5 + i * 11, py = yAt(px);
    if (ch === ' ') continue;
    if (BANNER_GONE.includes(i)) { x.fillStyle = '#8f8468'; x.fillRect(px - 3, py, 2, 2); x.fillRect(px + 2, py, 1, 1); continue; } // a corner left on the string
    x.save(); x.translate(px, py);
    if (i === n - 1) x.rotate(.9); else x.rotate((r() - .5) * .18); // the last one hangs by one corner
    x.fillStyle = '#a99c7c'; x.beginPath(); x.moveTo(-4.5, 0); x.lineTo(4.5, 0); x.lineTo(4.5, 9); x.lineTo(0, 13); x.lineTo(-4.5, 9); x.closePath(); x.fill();
    x.fillStyle = 'rgba(70,52,30,.45)'; x.fillRect(-4.5, 6 + r() * 3, 9, 2); // water stain
    x.fillStyle = '#5a1014'; x.fillText(ch, 0, 1.5);
    if (r() < .35) { x.fillStyle = '#4a0c10'; x.fillRect(-1 + r() * 3, 8, 1, 3 + r() * 3); } // a run
    x.restore();
  }
  return (SPR.bn = L.c);
}
/** a paper snowflake taped to a porthole, gone soft and grey */
function paperFlake() {
  if (SPR.pf) return SPR.pf;
  const L = layer(11, 11), x = L.x;
  x.strokeStyle = 'rgba(186,182,170,.9)'; x.lineWidth = 1; x.beginPath();
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; x.moveTo(5.5, 5.5); x.lineTo(5.5 + Math.cos(a) * 4.6, 5.5 + Math.sin(a) * 4.6); x.moveTo(5.5 + Math.cos(a) * 2.6, 5.5 + Math.sin(a) * 2.6); x.lineTo(5.5 + Math.cos(a + .5) * 3.6, 5.5 + Math.sin(a + .5) * 3.6); }
  x.stroke(); x.fillStyle = 'rgba(200,190,150,.6)'; x.fillRect(4, 0, 3, 1); // tape
  return (SPR.pf = L.c);
}
/** the Cryovault's tree: a dead pine, ornaments still on it, frozen standing up in a slab of ice with a crewman's hand */
function iceTree() {
  if (SPR.it) return SPR.it;
  const w = 50, h = 92, L = layer(w, h), x = L.x, r = seeded(2512);
  const sh = [[2, h], [4, 30], [13, 9], [22, 2], [33, 12], [41, 6], [47, 38], [48, h]];
  const path = () => { x.beginPath(); sh.forEach((p, k) => (k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
  path(); x.fillStyle = 'rgba(88,146,200,.24)'; x.fill();
  x.save(); path(); x.clip();
  // the tree: a trunk, tiers of dead needles drooping
  x.fillStyle = '#1b130c'; x.fillRect(24, 20, 3, h - 26);
  for (let t = 0; t < 6; t++) {
    const y = 22 + t * 10, hw = 5 + t * 3.4;
    x.fillStyle = t % 2 ? '#1a2a1c' : '#142218';
    x.beginPath(); x.moveTo(25.5, y - 8); x.lineTo(25.5 + hw, y + 4); x.lineTo(25.5 - hw, y + 4); x.closePath(); x.fill();
    strands(x, r, 25.5 - hw, y - 2, 25.5 + hw, y + 4, 10, '#2c3c24', 2.5, 1.6, .8, .6);
  }
  // ornaments and a drowned strand, still coloured under the ice
  const OC = ['#7a1a1c', '#8a6a24', '#2a5aa0', '#2a6a3a'];
  for (let i = 0; i < 9; i++) { x.fillStyle = OC[i % 4]; const oy = 26 + r() * 52, ow = 4 + (oy - 22) * .34; ell(x, 25.5 + (r() - .5) * ow * 2, oy, 1.4, 1.4); x.fill(); }
  x.strokeStyle = 'rgba(20,14,10,.8)'; x.lineWidth = .6; x.beginPath(); x.moveTo(17, 34); x.quadraticCurveTo(26, 44, 35, 38); x.moveTo(12, 56); x.quadraticCurveTo(26, 68, 40, 58); x.stroke();
  for (let i = 0; i < 8; i++) { x.fillStyle = ['rgba(214,138,44,.9)', 'rgba(196,44,32,.9)', 'rgba(168,206,232,.9)'][i % 3]; x.fillRect(15 + i * 3.2, 36 + Math.sin(i) * 2 + (i > 3 ? 18 : 0), 1, 1); }
  // a hand pressed against the ice from inside, at the base
  x.fillStyle = 'rgba(52,76,108,.9)'; x.fillRect(8, h - 16, 5, 6); x.fillRect(8, h - 20, 1, 4); x.fillRect(10, h - 21, 1, 5); x.fillRect(12, h - 20, 1, 4);
  // frost and cracks over it
  x.fillStyle = 'rgba(200,230,255,.14)'; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 6; k++) { x.fillStyle = `rgba(225,242,255,${.05 + r() * .12})`; x.beginPath(); x.moveTo(r() * w, r() * 30); x.lineTo(r() * w, 40 + r() * 50); x.lineTo(r() * w, 30 + r() * 60); x.fill(); }
  speck(x, r, 0, 0, w, h, 40, 'rgba(235,248,255,.5)');
  x.restore();
  x.strokeStyle = 'rgba(190,225,250,.55)'; x.lineWidth = 1; path(); x.stroke();
  return (SPR.it = L.c);
}

/** the Digestion Tanks' tree: a pine dropped into a vat, the needles eaten off, the branches gone to green wire, three
 *  ornaments still hanging on it and one strand, dead, the acid foaming where it touches */
function acidTree() {
  if (SPR.at) return SPR.at;
  const w = 30, h = 60, L = layer(w, h), x = L.x, r = seeded(2513);
  x.strokeStyle = '#173a30'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(15, 2); x.lineTo(15.5, h - 4); x.stroke(); // the trunk, bent
  x.lineWidth = .8;
  for (let t = 0; t < 8; t++) { // what is left of the branches: bare, drooping, eaten short
    const y = 6 + t * 6.4, l = 3 + t * 1.6 * (.6 + r() * .5);
    x.strokeStyle = t % 2 ? '#1e4c3e' : '#2a5e4c';
    x.beginPath(); x.moveTo(15, y); x.quadraticCurveTo(15 - l * .6, y + 1, 15 - l, y + 3 + r() * 2); x.moveTo(15.5, y + 1); x.quadraticCurveTo(15.5 + l * .6, y + 2, 15.5 + l, y + 4 + r() * 2); x.stroke();
  }
  strands(x, r, 6, 8, 24, 50, 30, 'rgba(60,110,70,.6)', 1.6, 1.8, 1.2, .5); // the last needles
  for (const [ox, oy, c] of [[9, 24, '#6e1a1a'], [21, 33, '#7a6224'], [12, 44, '#22406e']]) { x.fillStyle = c; ell(x, ox, oy, 1.8, 1.8); x.fill(); x.fillStyle = 'rgba(4,10,8,.9)'; x.fillRect(ox - 1, oy, 1, 1); }
  x.strokeStyle = 'rgba(14,20,16,.9)'; x.lineWidth = .6; x.beginPath(); x.moveTo(7, 20); x.quadraticCurveTo(16, 30, 24, 24); x.moveTo(5, 40); x.quadraticCurveTo(16, 50, 26, 40); x.stroke();
  x.fillStyle = 'rgba(170,255,225,.5)'; for (let k = 0; k < 14; k++) x.fillRect(4 + r() * 22 | 0, 4 + r() * (h - 8) | 0, 1, 1); // the acid fizzing on it
  x.fillStyle = 'rgba(60,200,170,.18)'; x.fillRect(0, 0, w, h);
  return (SPR.at = L.c);
}

// ---------------- Open Orbit: the station skyline strung with lights ----------------
// The MERIDIAN on the horizon (render/terrain.ts drawDerelict: parallax .12, base PH * .72, blocks from DERE). The crew
// ran lights along every roof edge, festoons from masthead to masthead and cones down every mast, and wound two of the
// comms masts into dark trees with a star on top that went out years ago. A stretch here and there is dead. Mode 0 draws
// the bulbs, mode 1 their glow over the dark (xmasLit), which is what carries them at phone size
const SKY = { B: 0, ix: 0 };
let TREES = null;
/** the two comms masts the crew dressed as trees: the widest plain roof near bake x 90 and near 720 */
function trees() {
  if (TREES) return TREES;
  TREES = [];
  for (const want of [90, 720]) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < DERE.length; i++) { const s = DERE[i], d = Math.abs(s.x + s.w / 2 - want); if (!s.sp && s.w >= 24 && d < bd) { bd = d; best = i; } }
    if (best >= 0) TREES.push(best);
  }
  return TREES;
}
/** a dead star for a masthead: tin, five points, one snapped off, gone black at the centre */
function deadStar() {
  if (SPR.ds) return SPR.ds;
  const L = layer(13, 13), x = L.x;
  x.fillStyle = '#4b4636'; x.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.4 : (k === 6 ? 3.2 : 6); x.lineTo(6.5 + Math.cos(a) * r, 6.5 + Math.sin(a) * r); }
  x.closePath(); x.fill();
  x.fillStyle = '#7a7254'; x.fillRect(5, 2, 1, 3); x.fillRect(3, 5, 2, 1);
  x.fillStyle = '#16140f'; x.fillRect(6, 6, 2, 2);
  return (SPR.ds = L.c);
}
function sbulb(mode, px, py, c, on, a, gr, every) {
  if (mode === 0) { ctx.globalAlpha = a * (on > .05 ? on : 1); ctx.fillStyle = on > .05 ? B_LIT[c] : B_DEAD[c]; ctx.fillRect(px | 0, py | 0, 1, 1); }
  else if (on > .05 && every) glow((px | 0) + .5, (py | 0) + .5, gr, B_RGB[c], .62 * a * on);
}
function skyline(mode, a) {
  if (a < .04) return;
  const B = (SKY.B = Math.round(PH * .72)), ix = (SKY.ix = Math.round(W * .55 - S.sc * .12)), T = S.T;
  const tw = (id) => (SET.flashes ? .62 + .38 * Math.sin(T * .06 + id * 1.3) : .85);
  for (let i = 0; i < DERE.length; i++) {
    const s = DERE[i], x = ix + s.x;
    if (x > W + 60 || x + s.w < -60) continue;
    const roof = B - s.h, dead = hash(i * 7.7 + .3) < .14; // a dead stretch
    // the roof edge, a bulb every 3 px
    if (hash(i * 4.13 + .7) < .85) for (let k = 1, px = x + 1; px < x + s.w - 1; px += 3, k++) {
      const id = i * 211 + k, c = (hash(id * 1.9) * 5) | 0, on = dead || hash(id * .53) < .12 ? 0 : tw(id);
      sbulb(mode, px, roof - 2, c, on, a, 5.5, k % 3 === 1);
    }
    // and roof to roof: a sagging strand to the next block's roof
    if (i + 1 < DERE.length && hash(i * 5.71 + .2) < .6) {
      const s2 = DERE[i + 1], xa = x + s.w * .4, xb = ix + s2.x + s2.w * .6, yb = B - s2.h, cy = (roof + yb) / 2 + 8 + hash(i * 2.2) * 8, m = Math.max(4, Math.round((xb - xa) / 3));
      if (mode === 0) { ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(10,6,10,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xa, roof); ctx.quadraticCurveTo((xa + xb) / 2, cy * 2 - (roof + yb) / 2, xb, yb); ctx.stroke(); }
      for (let j = 1; j < m; j++) {
        const id = i * 53 + j + 20000, u = j / m, v = 1 - u, px = xa + (xb - xa) * u, py = v * v * roof + 2 * u * v * (cy * 2 - (roof + yb) / 2) + u * u * yb + 1;
        const c = (hash(id * 1.9) * 5) | 0, on = dead || hash(id * .53) < .15 ? 0 : tw(id);
        sbulb(mode, px, py, c, on, a, 5.5, j % 3 === 0);
      }
    }
    if (s.sp) { // the mast's cone of lights
      const cx = x + Math.round(s.w / 2), ty = roof - s.sp, spread = Math.max(8, s.sp * .95);
      for (let r = 0; r < 5; r++) {
        const bx = cx - spread + r * spread / 2, m = Math.max(4, Math.round(s.sp / 2.2));
        for (let j = 1; j <= m; j++) {
          const u = j / m, id = i * 131 + r * 17 + j, c = (hash(id * 1.9) * 5) | 0, on = dead || hash(id * .61) < .15 ? 0 : tw(id);
          sbulb(mode, cx + (bx - cx) * u, ty + (roof - ty) * u + Math.sin(u * Math.PI) * 1.5, c, on, a, 5, j % 2 === 0);
        }
      }
      if (mode === 1) glow(cx + .5, ty, 4, '255,230,190', .45 * a);
      // dressed overall: a festoon to the next masthead along
      let k = i + 1; while (k < DERE.length && !DERE[k].sp) k++;
      if (k < DERE.length && DERE[k].x - s.x < 300) {
        const s2 = DERE[k], xb = ix + s2.x + Math.round(s2.w / 2), yb = B - s2.h - s2.sp, cy = Math.max(roof, B - s2.h) + 6, m = Math.max(6, Math.round((xb - cx) / 3));
        for (let j = 1; j < m; j++) {
          const id = i * 977 + j, u = j / m, v = 1 - u, px = cx + (xb - cx) * u, py = v * v * ty + 2 * u * v * cy + u * u * yb;
          if (px < -2 || px > W + 2) continue;
          const c = (hash(id * 2.3) * 5) | 0, on = hash(id * .37) < .2 ? 0 : tw(id);
          sbulb(mode, px, py, c, on, a, 5, j % 2 === 0);
        }
      }
    }
  }
  // the two trees: a dark cone of lattice and cable over the comms mast, lights wound round it, the dead star on top
  const TR = trees();
  for (let q = 0; q < TR.length; q++) {
    const s = DERE[TR[q]], cx = ix + s.x + Math.round(s.w / 2), base = B - s.h, h = 92 - q * 10, top = base - h, HW = 21;
    if (cx < -40 || cx > W + 40) continue;
    if (mode === 0) {
      ctx.globalAlpha = a;
      ctx.fillStyle = '#07060b'; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx + HW, base); ctx.lineTo(cx - HW, base); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1c1a26'; ctx.lineWidth = 1; ctx.beginPath(); // the lattice under the cable
      for (let y = top + 6; y < base; y += 6) { const hw = HW * (y - top) / h; ctx.moveTo(cx - hw, y); ctx.lineTo(cx + hw * .6, y + 6); ctx.moveTo(cx + hw, y); ctx.lineTo(cx - hw * .6, y + 6); }
      ctx.moveTo(cx, top - 6); ctx.lineTo(cx, base); ctx.stroke();
      ctx.save(); ctx.translate(cx + .5, top - 5); ctx.scale(1.4, 1.4); ctx.drawImage(deadStar(), -6.5, -6.5); ctx.restore();
    }
    for (let j = 0; j < 84; j++) {
      const v = j / 84, y = top + 3 + v * (h - 4), hw = 1.5 + v * (HW - 2), ph = v * 34 + q, px = cx + Math.sin(ph) * hw, front = Math.cos(ph) > -.2;
      const id = 5e3 + q * 101 + j, c = (hash(id * 1.9) * 5) | 0, on = hash(id * .43) < .14 || (j > 56 && j < 64) ? 0 : tw(id); // a run near the base is dead
      if (!front) { if (mode === 0) sbulb(0, px, y, c, on * .35, a, 0, 0); continue; }
      if (mode === 0) { ctx.globalAlpha = a; ctx.fillStyle = on > .05 ? B_LIT[c] : B_DEAD[c]; ctx.fillRect(Math.round(px), Math.round(y), 2, 2); if (on > .7) { ctx.fillStyle = B_HI[c]; ctx.fillRect(Math.round(px), Math.round(y), 1, 1); } }
      else if (on > .05 && j % 2 === 0) glow(Math.round(px) + 1, Math.round(y) + 1, 7, B_RGB[c], .6 * a * on);
    }
    // its aircraft warning lamp, still on: a slow red pulse (held steady with HELL FLASHES off)
    if (mode === 1) glow(cx + 7, top - 2, 4, '255,40,30', a * (SET.flashes ? .35 + .3 * Math.sin(T * .05) : .5));
  }
  ctx.globalAlpha = 1;
}

// ---------------- Open Orbit: things tumbling past ----------------
// What went out of the airlocks with the crew, frozen: a long snapped strand with a few bulbs still lit, a burst gift
// box with its tinsel streaming, a crewman in his suit tangled in a strand of lights, cracked baubles. Parallax .9 plus
// their own drift, in the top and bottom bands only, so they cross the ship's lane rarely and never sit on it. They
// draw in the far pass (under enemies, bullets and pods)
const SP_D = 330;
function giftBox() {
  if (SPR.gb) return SPR.gb;
  const L = layer(18, 16), x = L.x;
  x.fillStyle = '#21151a'; x.fillRect(2, 5, 14, 10); x.fillStyle = '#2f1f25'; x.fillRect(2, 5, 14, 2);
  x.fillStyle = '#5e1216'; x.fillRect(8, 5, 2, 10); x.fillRect(2, 9, 14, 2); // the ribbon, black-red with frost
  x.fillStyle = 'rgba(214,232,244,.7)'; x.fillRect(3, 5, 3, 1); x.fillRect(12, 14, 3, 1);
  x.fillStyle = '#090507'; x.beginPath(); x.moveTo(5, 5); x.lineTo(9, 2); x.lineTo(13, 5); x.closePath(); x.fill(); // burst open
  x.fillStyle = '#2f1f25'; x.fillRect(11, 0, 6, 2); // the lid, torn half off
  return (SPR.gb = L.c);
}
function crewman() {
  if (SPR.cm) return SPR.cm;
  const L = layer(20, 30), x = L.x;
  x.fillStyle = '#2a2e34'; x.fillRect(7, 9, 7, 10); x.fillRect(4, 10, 3, 8); x.fillRect(14, 8, 3, 7); x.fillRect(16, 5, 2, 4); // suit, an arm up
  x.fillRect(7, 19, 3, 9); x.fillRect(11, 19, 3, 7); x.fillRect(12, 26, 4, 2);
  ell(x, 10.5, 5.5, 4.2, 4.2); x.fill();
  x.fillStyle = '#0b1014'; ell(x, 9.6, 5.6, 2.8, 2.4); x.fill(); // the visor
  x.fillStyle = 'rgba(220,236,246,.85)'; x.fillRect(8, 4, 2, 1); x.fillRect(10, 7, 1, 1); // frost on it
  x.fillStyle = '#3e434a'; x.fillRect(7, 9, 7, 1);
  x.strokeStyle = WIRE; x.lineWidth = 1; x.beginPath(); x.moveTo(2, 9); x.lineTo(17, 14); x.lineTo(3, 18); x.lineTo(16, 23); x.lineTo(1, 27); x.stroke(); // the strand round him
  x.fillStyle = '#2a2622'; for (const [bx, by] of [[5, 10], [11, 12], [14, 16], [7, 17], [10, 20], [6, 24]]) x.fillRect(bx, by, 2, 2);
  return (SPR.cm = L.c);
}
const CM_LIT = [[11, 12, 0], [10, 20, 1], [6, 24, 4]]; // the three of its bulbs still lit, in sprite px
function drifters(mode, a) {
  if (a < .04) return;
  const sc = S.sc * .9 + S.T * .22, T = S.T;
  for (let n = Math.floor((sc - 220) / SP_D), n1 = Math.floor((sc + W + 220) / SP_D); n <= n1; n++) {
    const h = hash(n * 9.17 + .31), cx = n * SP_D + 60 + hash(n * 5.5) * 200 - sc, lo = hash(n * 3.9) < .5;
    const cy = (lo ? 200 + hash(n * 2.1) * 30 : 44 + hash(n * 2.1) * 40) + Math.sin(T * .006 + n) * 5;
    if (cx < -110 || cx > W + 110) continue;
    const ang = T * .006 * (hash(n * 1.3) - .5) + h * 6, ca = Math.cos(ang), sa = Math.sin(ang);
    ctx.globalAlpha = a;
    if (h < .4) { // a long snapped strand, stiff with frost
      const R = 52 + h * 50, bend = 26 * (hash(n * 2.6) - .3);
      const x0 = cx - ca * R, y0 = cy - sa * R * .5, x1 = cx + ca * R, y1 = cy + sa * R * .5, qx = cx - sa * bend, qy = cy + ca * bend * .5;
      if (mode === 0) { ctx.strokeStyle = '#46525c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(qx, qy, x1, y1); ctx.stroke(); }
      const m = Math.round(R / 3.2);
      for (let j = 0; j <= m; j++) {
        const u = j / m, v = 1 - u, x = v * v * x0 + 2 * u * v * qx + u * u * x1, y = v * v * y0 + 2 * u * v * qy + u * u * y1, id = n * 83 + j;
        const lit = hash(id * .71) < .3 && !(j > m * .4 && j < m * .6), c = (hash(id * 1.37) * 5) | 0, xi = Math.round(x), yi = Math.round(y);
        if (mode === 1) { if (lit) glow(xi + 1, yi + 2, 7, B_RGB[c], .6 * a); continue; }
        ctx.fillStyle = '#1b1713'; ctx.fillRect(xi, yi, 2, 1);
        ctx.fillStyle = lit ? B_LIT[c] : B_DEAD[c]; ctx.fillRect(xi, yi + 1, 2, 2);
        ctx.fillStyle = lit ? B_HI[c] : 'rgba(214,230,240,.8)'; ctx.fillRect(xi, yi + 1, 1, 1);
      }
      if (mode === 0) { ctx.fillStyle = '#6a5a40'; ctx.fillRect(Math.round(x1), Math.round(y1), 2, 1); }
    } else if (h < .62) { // a gift box burst open, the tinsel streaming out behind it
      if (mode === 0) {
        ctx.strokeStyle = 'rgba(176,186,194,.85)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let k = 0; k < 4; k++) { const q = ang + k * .35 - .5, L = 22 + k * 7; ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + Math.cos(q) * L * .5 + Math.sin(T * .02 + k) * 3, cy + Math.sin(q) * L * .5, cx + Math.cos(q + .3) * L, cy + Math.sin(q + .3) * L); }
        ctx.stroke();
        for (let k = 0; k < 9; k++) { const q = ang + (k % 4) * .35 - .2, d = 8 + k * 3.4; ctx.fillStyle = ((T + k * 11) % 50) < 3 && SET.flashes ? '#fff6dc' : '#c8d0d6'; ctx.fillRect(Math.round(cx + Math.cos(q) * d), Math.round(cy + Math.sin(q) * d), 1, 1); }
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang * 2); ctx.drawImage(giftBox(), -9, -8); ctx.restore();
      } else glow(cx, cy, 8, '200,215,230', .2 * a);
    } else if (h < .8) { // a crewman, tangled in a strand, three of its bulbs still burning
      const rot = ang * 1.5, cr = Math.cos(rot), sr = Math.sin(rot);
      if (mode === 0) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(crewman(), -10, -15); ctx.restore(); }
      for (let k = 0; k < 3; k++) {
        const [bx, by, c] = CM_LIT[k], lx = bx - 10 + 1, ly = by - 15 + 1, px = cx + lx * cr - ly * sr, py = cy + lx * sr + ly * cr;
        if (mode === 0) { ctx.fillStyle = B_LIT[c]; ctx.fillRect(Math.round(px - 1), Math.round(py - 1), 2, 2); }
        else glow(px, py, 7, B_RGB[c], .6 * a);
      }
    } else if (mode === 0) { // a bauble the size of a fist and its shards
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.scale(1.5, 1.5); ctx.drawImage(bauble(n & 3, 1), -7, -8); ctx.restore();
      ctx.fillStyle = 'rgba(200,214,224,.85)';
      for (let k = 0; k < 6; k++) { const d = 14 + k * 6, q = ang * 1.3 + k * 1.9; ctx.fillRect(Math.round(cx + Math.cos(q) * d), Math.round(cy + Math.sin(q) * d * .6), k & 1 ? 1 : 2, 1); }
    } else glow(cx - 3, cy - 3, 6, '210,225,240', .3 * a);
  }
  ctx.globalAlpha = 1;
}

// ---------------- frost on the glass: the corners of the screen, in the cold stages ----------------
let FROST = null;
/** three corner sprites [canvas, x, y]: the bloom and needles are baked once, the frame only places them */
function frostLayer() {
  if (FROST) return FROST;
  // rime on the canopy glass: a soft white bloom in each corner and needles of hoar frost, densest at the edge,
  // thinning to nothing a short way in. Short straight needles at three angles (60 degrees apart): ice, not web
  const corner = (ox, oy, R, n, seed) => {
    const L = layer(R, R), x = L.x, r = seeded(seed), cx = ox ? R : 0, cy = oy ? R : 0;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(206,226,240,.42)'); g.addColorStop(.6, 'rgba(206,226,240,.1)'); g.addColorStop(1, 'rgba(206,226,240,0)');
    x.fillStyle = g; x.fillRect(0, 0, R, R);
    for (let i = 0; i < n; i++) {
      const d = R * Math.pow(r(), 1.8), q = r() * TAU, px = cx + Math.cos(q) * d, py = cy + Math.sin(q) * d;
      if (px < 0 || py < 0 || px > R || py > R) continue;
      const k = 1 - d / R, a = Math.floor(r() * 3) * Math.PI / 3 + .26, l = 1 + r() * 3.5 * k;
      x.fillStyle = `rgba(226,240,250,${.25 + .55 * k * r()})`;
      if (r() < .5) x.fillRect(px | 0, py | 0, 1, 1);
      else { x.save(); x.translate(px, py); x.rotate(a); x.fillRect(-l / 2, 0, l, .8); x.restore(); }
    }
    return L.c;
  };
  return (FROST = [[corner(0, 1, 78, 1400, 1224), 0, PH - 78], [corner(1, 1, 66, 1100, 1225), W - 66, PH - 66], [corner(1, 0, 46, 500, 1226), W - 46, 0]]);
}

// ---------------- the corridors: what the crew put up ----------------
// drawInterior's back wall (render/terrain.ts): bays every 96 px at parallax .3, a pillar at the bay's left (24 wide), a
// porthole at x+58, an arch over it. Pennants across two bays, wreaths and stockings on the pillars, paper snowflakes
// taped to the glass
function corridor(a) {
  if (a < .04) return;
  const sp = 96, sc = S.sc, off = -(sc * .3 % sp), base = Math.floor(sc * .3 / sp), cy = PH * .42;
  ctx.globalAlpha = a;
  for (let x = off - sp * 2; x < W + sp; x += sp) {
    const idx = Math.round((x - off) / sp + base), h = hash(idx * 3.17 + .4);
    if (idx % 4 === 1 && hash(Math.floor(idx / 4) * 1.7) < .85) ctx.drawImage(banner(), Math.round(x + 22), 122); // across two bays, under the portholes
    if (h < .3) ctx.drawImage(wreath(), Math.round(x + 1), 146);
    else if (h < .62) { // stockings on nails down the pillar
      for (let k = 0; k < 2; k++) { const sw = Math.sin(S.T * .02 + idx + k) * .05; ctx.save(); ctx.translate(Math.round(x + 7 + k * 8), 160 + k * 3); ctx.rotate(sw); ctx.drawImage(stocking(idx + k), -4, 0); ctx.restore(); }
    }
    if (hash(idx * 5.3 + .1) < .45) { const pf = paperFlake(); ctx.drawImage(pf, Math.round(x + 58 - 14), Math.round(cy - 12)); ctx.drawImage(pf, Math.round(x + 58 + 5), Math.round(cy + 4)); }
  }
  ctx.globalAlpha = 1;
}

// ---------------- the Drive chamber: its hanging spine wound with lights like a tree ----------------
function coreSpine(mode, a) {
  if (a < .04) return;
  const cx = W - 110, yT = PH / 2 - 150, h = 320, sw = 13;
  for (let j = 0; j < 46; j++) {
    const y = yT + 40 + j * 5.2, ph = y * .16, x = cx + Math.sin(ph) * (sw + j * .12), front = Math.cos(ph) > 0;
    if (y > PH || y < 0) continue;
    const id = 9000 + j, on = bstate(id) * brown(9000), c = [0, 0, 1, 4][j & 3];
    if (mode === 0) { ctx.globalAlpha = a * (front ? 1 : .45); drawBulb(x, y, c, front ? on : on * .4, false); }
    else if (mode === 1 && front && on > .05) glow(x + 1, y + 2, 7, B_RGB[c], .65 * on * a);
  }
  ctx.globalAlpha = 1;
}

// ---------------- the Furnace: stockings hung over the incinerator mouths ----------------
// The far wall's mouths (render/biomeart.ts L.fireFar) come from a seeded layout; the same seed and the same draws give
// the same three mouths per 320 px tile, so the stockings hang on them, not beside them
let FIRE = null;
function fireMouths() {
  if (FIRE) return FIRE;
  const key = 'fireFar', r = rng(key.length * 7919 + key.charCodeAt(0) * 131 + key.charCodeAt(key.length - 1) * 17);
  for (let y = 64; y < PH; y += 7) for (let i = ((y / 7) % 2) * 8; i < LW; i += 16) { r(); r(); }
  FIRE = [];
  for (let i = 0; i < 3; i++) {
    const cx = 52 + i * 106 + r() * 16, w = 40 + r() * 10, h = 58 + r() * 14, by = PH * .66 + r() * 16;
    for (let k = 0; k < 9; k++) r(); // the dead standing in it
    FIRE.push({ cx, w, top: by - h - 4 });
  }
  return FIRE;
}
function furnace(mode, a) {
  if (a < .04) return;
  const M = fireMouths(), x0 = -Math.round(((S.sc * .1) % LW + LW) % LW);
  ctx.globalAlpha = a;
  for (let t = x0; t < W; t += LW) for (let i = 0; i < 3; i++) {
    const m = M[i], px = t + m.cx; if (px < -60 || px > W + 60) continue;
    const y = m.top - 3, hw = m.w / 2 + 6, id = (Math.round((S.sc * .1 - t) / LW) * 3 + i) | 0;
    if (mode === 0) {
      ctx.fillStyle = '#120806'; ctx.fillRect(Math.round(px - hw), Math.round(y), Math.round(hw * 2), 2); // the iron rail
      ctx.fillStyle = '#3a2418'; ctx.fillRect(Math.round(px - hw), Math.round(y), Math.round(hw * 2), 1);
      for (let k = 0; k < 3; k++) {
        const sx = px - m.w * .3 + k * m.w * .3, sw = Math.sin(S.T * .05 + k * 1.7 + i) * .08; // swaying in the heat
        ctx.save(); ctx.translate(Math.round(sx), Math.round(y + 1)); ctx.rotate(sw); ctx.drawImage(stocking(i + k), -4, 0); ctx.restore();
      }
    }
    { // a garland swagged to the next mouth: dry, brown, most of its needles gone, a strand of lights wound through it
      const nx = i < 2 ? t + M[i + 1].cx : t + LW + M[0].cx, ny = i < 2 ? M[i + 1].top - 3 : M[0].top - 3;
      const gx0 = px + hw, gy0 = y - 2, gx1 = nx - hw, gy1 = ny - 2, gcx = (px + nx) / 2, gcy = Math.max(y, ny) + 12;
      if (mode === 0) {
        ctx.strokeStyle = '#2a1e10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.quadraticCurveTo(gcx, gcy, gx1, gy1); ctx.stroke();
        ctx.strokeStyle = '#4a3418'; ctx.lineWidth = 1; ctx.stroke();
      }
      strand(mode === 0 ? 0 : 1, gx0, gy0 + 1, gcx, gcy + 1, gx1, gy1 + 1, 4000 + id * 37, PALS.fire, 0, a);
    }
    if (mode === 1) { // the stocking that has caught: a small flame at its toe
      const k = id % 3, sx = px - m.w * .3 + k * m.w * .3, f = .6 + .4 * Math.sin(S.T * .4 + id) * Math.sin(S.T * .13);
      if (hash(id * 2.3) < .5) { glow(sx - 2, y + 13, 5 + 2 * f, '255,120,30', .5 * a * f); ctx.fillStyle = 'rgba(255,200,90,.9)'; ctx.fillRect(Math.round(sx - 3), Math.round(y + 11 - f * 2), 1, 2); }
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------- the Digestion Tanks: a strand drowned in each vat, a bauble floating on the acid ----------------
let VATS = null;
function vats() {
  if (VATS) return VATS;
  const key = 'acidFar', r = rng(key.length * 7919 + key.charCodeAt(0) * 131 + key.charCodeAt(key.length - 1) * 17);
  VATS = [];
  for (let i = 0; i < 2; i++) {
    const cx = 80 + i * 160 + r() * 16, w = 64 + r() * 14, top = 46 + r() * 30, lvl = top + 26 + r() * 20;
    for (let k = 0; k < 3 + 42; k++) r(); // the body, the bubbles
    VATS.push({ cx, w, top, lvl });
  }
  return VATS;
}
function digestion(mode, a) {
  if (a < .04) return;
  const V = vats(), x0 = -Math.round(((S.sc * .12) % LW + LW) % LW);
  for (let t = x0; t < W; t += LW) for (let i = 0; i < 2; i++) {
    const v = V[i], px = t + v.cx; if (px < -60 || px > W + 60) continue;
    const L = px - v.w / 2 + 6, R = px + v.w / 2 - 8, yT = v.top - 6, id = 7000 + i * 31;
    // the strand off the vat's lip, its low end under the surface
    const x0s = L, y0s = yT, x1s = R, y1s = yT + 2, cxs = px, cys = v.lvl + 22;
    ctx.globalAlpha = a;
    if (mode === 0 && i === 1) { ctx.globalAlpha = a * .85; ctx.drawImage(acidTree(), Math.round(px + v.w * .1), Math.round(v.lvl + 6)); ctx.globalAlpha = a; } // the tree they dropped in
    if (mode === 0) { ctx.strokeStyle = WIRE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0s, y0s); ctx.quadraticCurveTo(cxs, cys, x1s, y1s); ctx.stroke(); }
    const m = 12;
    for (let j = 1; j < m; j++) {
      const u = j / m, w = 1 - u, x = w * w * x0s + 2 * u * w * cxs + u * u * x1s, y = w * w * y0s + 2 * u * w * cys + u * u * y1s, under = y > v.lvl;
      const c = [2, 4, 1, 3][j & 3], on = under ? (hash(id + j) < .5 ? .5 : 0) : bstate(id + j);
      if (mode === 0) drawBulb(x, y, under ? 2 : c, on, false);
      else if (mode === 1 && on > .05) glow(x + 1, y + 2, under ? 10 : 7, under ? '60,230,180' : B_RGB[c], (under ? .5 : .65) * on * a);
    }
    if (mode === 0) { // a bauble bobbing on the surface, half eaten
      const bx = px + (i ? -12 : 14) + Math.sin(S.T * .01 + i) * 3, by = v.lvl - 5 + Math.sin(S.T * .04 + i * 2) * .8;
      ctx.drawImage(bauble(i ? 3 : 0, 2), Math.round(bx - 7), Math.round(by - 8));
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------- the Sinus: tinsel wound round its mucus ropes, a bauble stuck halfway down one ----------------
// the ropes are render/biomeart.ts drawBiomeBG's (parallax .45, slots of 70 px, hash() of the slot): the same sums here
function sinus(a) {
  if (a < .04) return;
  const sc = S.sc, t = S.T;
  ctx.globalAlpha = a;
  for (let n = Math.floor((sc * .45 - 40) / 70); n < (sc * .45 + W + 40) / 70; n++) {
    const hh = hash(n * 2.17 + 9); if (hh > .55) continue;
    const x0 = n * 70 + hh * 40 - sc * .45, sw = Math.sin(t * .015 + n) * 8, len = PH * (.45 + hh * .7);
    if (hash(n * 4.4 + .2) < .55) {
      const gold = hash(n * 1.1) < .4;
      for (let j = 2; j < 15; j++) {
        const u = j / 16, w = 1 - u, x = w * w * x0 + 2 * u * w * (x0 + sw) + u * u * (x0 + sw * .4), y = w * w * -2 + 2 * u * w * (len * .55) + u * u * len;
        const z = (j & 1) ? 1.6 : -1.6, glint = SET.flashes ? ((t + n * 13 + j * 7) % 46) < 3 : j % 5 === 0;
        ctx.fillStyle = glint ? '#fff6dc' : gold ? '#8a7434' : '#8c949a';
        ctx.fillRect(Math.round(x + z), Math.round(y), 1, 2);
        ctx.fillStyle = gold ? '#4a3d1a' : '#4b5257'; ctx.fillRect(Math.round(x - z * .5), Math.round(y + 2), 1, 1);
      }
    }
    if (hh < .16) { // a bauble caught in it, glazed over
      const u = .72, w = 1 - u, x = w * w * x0 + 2 * u * w * (x0 + sw) + u * u * (x0 + sw * .4), y = 2 * u * w * (len * .55) + u * u * len - 2 * w * w;
      ctx.drawImage(bauble((n & 1) + 1, 0), Math.round(x - 7), Math.round(y - 8));
      ctx.fillStyle = 'rgba(220,205,110,.45)'; ell(ctx, x, y + 1, 5, 6); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------- the Cryovault: a tree frozen standing up, every few bays ----------------
function cryo(a) {
  if (a < .04) return;
  const sc = S.sc * .2, sp = 420;
  ctx.globalAlpha = a * .9;
  for (let n = Math.floor((sc - 60) / sp), n1 = Math.floor((sc + W) / sp); n <= n1; n++) {
    if (hash(n * 6.1 + .4) > .8) continue;
    const x = n * sp + 90 + hash(n * 2.7) * 220 - sc; if (x < -60 || x > W + 10) continue;
    ctx.drawImage(iceTree(), Math.round(x), Math.round(PH - 92 - 4 - hash(n) * 10));
  }
  ctx.globalAlpha = 1;
}

// ---------------- baubles grown into the walls ----------------
function wallBaubles() {
  if (!(S.kind === 'corr' || S.kind === 'snot')) return;
  const sc = S.sc, v = 0;
  ctx.globalAlpha = S.k;
  for (let n = Math.floor((sc - 20) / 46), n1 = Math.floor((sc + W + 20) / 46); n <= n1; n++) {
    const h = hash(n * 8.31 + .77); if (h > .26) continue;
    const wx = n * 46 + h * 30, top = h < .12, y = top ? ceilAt(wx) : floorAt(wx), x = wx - sc;
    if (top ? y < 4 : y > PH - 4) continue;
    const B = bauble((n & 3), v), yy = top ? y - 4 : y + 4; // sunk most of the way into the wall
    ctx.fillStyle = S.kind === 'snot' ? 'rgba(150,120,40,.75)' : 'rgba(110,30,32,.8)';
    ell(ctx, x, yy + (top ? -1 : 1), 6.6, 4.6); ctx.fill(); // the lip of tissue it is set in
    ctx.drawImage(B, Math.round(x - 7), Math.round(yy - 8.5));
    if (S.kind === 'snot') { ctx.fillStyle = 'rgba(225,210,110,.35)'; ell(ctx, x, yy, 5.6, 5.6); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

// ---------------- the snowfall ----------------
const NF = 72;
let FL = null;
function flakes() {
  if (FL) return FL;
  FL = new Float32Array(NF * 4);
  for (let i = 0; i < NF; i++) { FL[i * 4] = hash(i * 1.37 + .1); FL[i * 4 + 1] = hash(i * 2.91 + .3); FL[i * 4 + 2] = hash(i * 4.13 + .7); FL[i * 4 + 3] = hash(i * 7.7 + .9) * TAU; }
  return FL;
}
/** per stage: count, colour, fall speed, drift, scroll parallax, and where it melts (0 = never) */
const SNOWFALL = {
  space: { n: 60, col: '#e2f0fa', a: .9, vy: .05, vx: .22, par: .55, melt: 0, glint: 1, near: .55 }, // ice crystals, crossing, catching the sun
  hull: { n: 40, col: '#d6e4ee', a: .7, vy: .14, vx: .18, par: .7, melt: 0, glint: 1 },
  corr: { n: 26, col: '#b8cad8', a: .45, vy: .22, vx: .05, par: .85, melt: 0, glint: 0 }, // frost shaken off the vents
  core: { n: 22, col: '#e0a49a', a: .4, vy: .16, vx: .03, par: .8, melt: 0, glint: 0 }, // lit red by the well
  ice: { n: 70, col: '#eef6fb', a: .7, vy: .42, vx: .12, par: .8, melt: 0, glint: 0 },
  acid: { n: 18, col: '#d8ece4', a: .5, vy: .3, vx: .04, par: .8, melt: .72, glint: 0 }, // gone before the vats
  fire: { n: 16, col: '#e8e0d8', a: .5, vy: .34, vx: .03, par: .8, melt: .5, glint: 0 }, // gone halfway down, in the heat
  snot: { n: 24, col: '#e8e2c4', a: .45, vy: .18, vx: .04, par: .8, melt: 0, glint: 0 },
};
function snowfall() {
  const P = SNOWFALL[S.kind], F = flakes(), T = S.T, Wp = W + 20, Pp = PH + 10;
  ctx.fillStyle = P.col;
  for (let i = 0; i < P.n; i++) {
    const o = i * 4, spd = F[o + 2], near = spd > (P.near || .72), par = P.par * (near ? 1.35 : .7 + spd * .4);
    let x = (F[o] * Wp - S.sc * par - T * P.vx * (.5 + spd) + Math.sin(T * .017 + F[o + 3]) * 3) % Wp; if (x < 0) x += Wp; x -= 10;
    const y = (F[o + 1] * Pp + T * P.vy * (.6 + spd * .9)) % Pp - 5;
    let a = P.a * (.45 + .55 * spd) * S.k;
    if (P.melt) { const q = y / PH - (P.melt - .25); if (q > 0) a *= Math.max(0, 1 - q / .25); }
    if (a < .03) continue;
    ctx.globalAlpha = a;
    const xi = Math.round(x), yi = Math.round(y);
    if (P.glint && ((T + i * 37) % 150) < 6) { ctx.fillRect(xi - 1, yi, 3, 1); ctx.fillRect(xi, yi - 1, 1, 3); }
    else ctx.fillRect(xi, yi, near ? 2 : 1, near ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}

// ---------------- the hooks ----------------
const PROF = () => typeof window !== 'undefined' && window.__xmasProf;
let pt = 0;
const p0 = () => { if (PROF()) pt = performance.now(); };
const p1 = () => { const p = PROF(); if (p) { p.ms += performance.now() - pt; } };
const skyA = () => S.sp * (1 - S.corr) * (layout().terrain.hT ? 1 - (1 - SPACE.deckDim) * S.hull : 1) * (S.b ? 1 - S.bk : 1);

/** after drawBG: the far layers */
export function xmasBack() {
  scene();
  if (!S.ok) return;
  p0();
  const PR = PROF(); if (PR) PR.n++;
  const sky = skyA();
  skyline(0, sky);
  drifters(0, sky);
  corridor(S.inner * (S.b ? 1 - S.bk : 1));
  coreSpine(0, S.core);
  if (S.b === 'fire') furnace(0, S.bk);
  else if (S.b === 'acid') digestion(0, S.bk);
  else if (S.b === 'snot') sinus(S.bk);
  else if (S.b === 'ice') cryo(S.bk);
  p1();
}
/** after drawTerrain + drawDecor: the walls */
export function xmasTerrain() {
  if (!S.ok) return;
  p0();
  floorStrands(0);
  if (COLD[S.kind]) {
    snowCap(S.kind === 'corr' ? 1.6 : 3.4, S.kind === 'corr' ? SNOW.frost : SNOW.fill, S.kind === 'corr' ? SNOW.frostE : SNOW.edge);
    icicles(S.kind === 'corr' ? .8 : 1);
  }
  wallBaubles();
  ceilStrands(0);
  ceilStrands(2);
  floorStrands(2);
  p1();
}
/** before the lighting pass: the snowfall */
export function xmasFront() {
  if (!S.ok) return;
  p0();
  snowfall();
  const fr = FROST_A[S.kind];
  if (fr) { ctx.globalAlpha = fr * S.k; const F = frostLayer(); for (let i = 0; i < 3; i++) ctx.drawImage(F[i][0], F[i][1], F[i][2]); ctx.globalAlpha = 1; }
  p1();
}
/** after the lighting pass: the bulbs' glow over the dark */
export function xmasLit() {
  if (!S.ok) return;
  p0();
  ctx.globalCompositeOperation = 'lighter';
  ceilStrands(1);
  floorStrands(1);
  coreSpine(1, S.core);
  skyline(1, skyA());
  drifters(1, skyA());
  if (S.b === 'fire') furnace(1, S.bk);
  else if (S.b === 'acid') digestion(1, S.bk);
  ctx.globalCompositeOperation = 'source-over';
  p1();
}
