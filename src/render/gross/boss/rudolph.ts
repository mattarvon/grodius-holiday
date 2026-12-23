// @ts-nocheck
// THE LEAD REINDEER: the art (HOLIDAY GRODIUS; sim enemies/boss/rudolph.ts, geometry enemies/boss/_xmas.ts RD).
// The head alone, facing the ship: cut off at the neck (the stump ragged, the windpipe and a vertebra showing, the
// neck still draining), the bridle still buckled on with its tarnished bells, the antlers huge and stripped, the velvet
// hanging off them in strips. The eye is wet and black and stays on you. The nose still burns: it is the only clean
// colour in the fight, and it is the telegraph, brightening through every tell. From the slip on, the hide has torn
// back off the muzzle and the bone and the teeth show.
// Baked once into layers at 2x (render/xmas/paint.ts, seeded), posed per frame: the antlers toss on THE ANTLERS, the
// jaw hangs, the nose pulses. Tells in under(): the beam's line (dashed while it tracks, solid once it locks).
// Render only: e.t / $.T for motion, no RNG at draw, no allocation per frame.
import { $ } from '../../../state';
import { ctx } from '../../../core';
import { glow, light } from '../../util';
import { RD } from '../../../enemies/boss/_xmas';
import { PAL, blotch, drip, ell, layer, seeded, shade, speck, strands } from '../../xmas/paint';

const S = 2;
let L = null;
const OX = 70, OY = 112; // the head's origin in the layers (art px): room above for the antlers

function muzzlePath(x) {
  // a reindeer's: broad and blunt, the forehead sloping straight down into it, the lip square at the end
  x.beginPath();
  x.moveTo(-2, -20); x.quadraticCurveTo(-22, -16, -38, -6); x.quadraticCurveTo(-50, 0, -50, 8);
  x.quadraticCurveTo(-50, 17, -42, 19); x.quadraticCurveTo(-24, 24, -4, 22); x.closePath();
}
function headPath(x) { x.beginPath(); x.ellipse(12, -4, 25, 21, -.15, 0, Math.PI * 2); }

function bakeHead(slipped) {
  const { c, x } = layer(140 * S, 160 * S), r = seeded(slipped ? 71 : 70);
  x.scale(S, S); x.translate(OX, OY);
  // the stump: torn hide over red meat, the windpipe, a white knob of vertebra, strings hanging
  x.fillStyle = PAL.bloodD; x.beginPath(); x.moveTo(28, -20); x.quadraticCurveTo(48, -8, 46, 14); x.quadraticCurveTo(42, 32, 24, 34); x.lineTo(20, -16); x.fill();
  x.save(); x.clip(); blotch(x, r, 20, -24, 50, 38, 30, PAL.blood, 1.5, 4, .7); blotch(x, r, 20, -24, 50, 38, 14, PAL.clot, 1, 3, .8); x.restore();
  x.fillStyle = PAL.boneD; ell(x, 41, 0, 3.4, 4.2, .4); x.fill(); x.fillStyle = '#b8ad92'; ell(x, 40.4, -.6, 2.2, 2.6, .4); x.fill(); // the vertebra, end on, the cord in it
  x.strokeStyle = '#c9a39a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(34, 20); x.quadraticCurveTo(40, 28, 37, 36); x.stroke(); // the windpipe
  x.strokeStyle = PAL.blood; x.lineWidth = 1; for (let i = 0; i < 6; i++) { const sx = 26 + r() * 18, sy = 26 + r() * 6; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + (r() - .5) * 4, sy + 8, sx + (r() - .5) * 6, sy + 10 + r() * 14); x.stroke(); }
  // the throat mane: long hair that was white, hanging in matted locks under the jaw and the cut, dark with what ran into it
  for (let i = 0; i < 26; i++) {
    const u = i / 25, rx = -8 + u * 36, ry = 18 + Math.sin(u * 3) * 4 + u * 4, len = 10 + r() * 16 + Math.sin(u * 3.1) * 8;
    x.strokeStyle = r() < .25 ? PAL.furDD : r() < .6 ? PAL.furD : PAL.fur; x.lineWidth = 1.6 + r() * 2; x.lineCap = 'round';
    x.beginPath(); x.moveTo(rx, ry); x.quadraticCurveTo(rx + (r() - .5) * 5, ry + len * .6, rx - 2 + (r() - .5) * 6, ry + len); x.stroke();
    if (r() < .35) { x.strokeStyle = PAL.bloodD; x.lineWidth = 1.2; x.beginPath(); x.moveTo(rx, ry + len * .5); x.lineTo(rx - 1, ry + len); x.stroke(); }
  }
  // the head and the muzzle: brown hide, greying at the face, frost-burnt at the edges
  headPath(x); x.fillStyle = PAL.hide; x.fill();
  muzzlePath(x); x.fillStyle = PAL.hide; x.fill();
  x.save(); headPath(x); x.clip(); blotch(x, r, -14, -28, 40, 20, 30, PAL.hideD, 1.5, 5, .55); blotch(x, r, -14, -28, 40, 20, 14, PAL.hideL, 1, 3, .4); strands(x, r, -14, -26, 40, 18, 150, PAL.hideL, 3, 2.4, .8, .6); strands(x, r, -14, -26, 40, 18, 60, PAL.hideD, 3, 2.6, .8, .7); headPath(x); shade(x, 12, -4, 25, 21, .2, .7); x.restore();
  x.save(); muzzlePath(x); x.clip();
  x.fillStyle = '#6e5a48'; x.globalAlpha = .5; x.fillRect(-52, -10, 30, 30); x.globalAlpha = 1; // the grey of an old animal's face
  blotch(x, r, -52, -20, 0, 24, 26, PAL.hideD, 1.2, 4, .5); strands(x, r, -50, -18, 0, 22, 130, PAL.hideL, 2.6, 3.0, .5, .55);
  x.fillStyle = 'rgba(30,18,12,.65)'; x.fillRect(-52, 14, 56, 10); // the underjaw in shadow
  if (slipped) {
    // the hide torn back off the muzzle: bone, the long row of teeth, the hide's raw edge rolled back
    x.fillStyle = PAL.bone; x.beginPath(); x.moveTo(-50, 2); x.quadraticCurveTo(-42, -10, -20, -12); x.lineTo(-16, 20); x.quadraticCurveTo(-38, 22, -50, 16); x.closePath(); x.fill();
    blotch(x, r, -52, -12, -16, 22, 16, PAL.boneD, 1, 3, .6); blotch(x, r, -52, -12, -16, 22, 6, PAL.blood, 1, 2.5, .7);
    x.fillStyle = PAL.tooth; for (let i = 0; i < 9; i++) x.fillRect(-47 + i * 3.4, 15 + (i & 1) * .6, 2, 3 + r() * 1.5);
    x.strokeStyle = PAL.bloodL; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-20, -12); x.quadraticCurveTo(-14, 4, -16, 21); x.stroke();
  }
  muzzlePath(x); shade(x, -26, 4, 28, 18, .16, .6);
  x.restore();
  // the nostril under the nose, the lip, the slack mouth with a black tongue at the corner
  x.fillStyle = '#140906'; ell(x, -46, 11, 2, 1.4, .4); x.fill();
  x.strokeStyle = '#120a06'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-48, 16); x.quadraticCurveTo(-30, 20, -10, 17); x.stroke();
  x.fillStyle = '#2a0a10'; ell(x, -22, 20, 4, 2.4, .3); x.fill();
  // the eye: half under a heavy lid, the rim raw, a filmed amber iris with the flat goat's pupil; it stays on you
  x.fillStyle = '#3a1a16'; ell(x, -2, -8, 7.4, 5.6); x.fill();
  x.fillStyle = '#6a2a22'; ell(x, -2, -7.4, 6.4, 4.4); x.fill(); // the raw rim
  x.fillStyle = '#8a7a3a'; ell(x, -2.4, -7.2, 5, 3.4); x.fill();
  x.fillStyle = 'rgba(200,210,190,.35)'; ell(x, -3, -7.6, 4.4, 2.6); x.fill(); // the film over it
  x.fillStyle = '#050304'; x.fillRect(-5.6, -7.8, 6.6, 1.5); // the pupil, flat
  x.strokeStyle = '#8a1a1a'; x.lineWidth = .5; x.beginPath(); x.moveTo(-6.8, -6.6); x.lineTo(-4.8, -7.2); x.moveTo(1.6, -6.4); x.lineTo(.2, -7); x.stroke(); // veins
  x.fillStyle = PAL.hideD; x.beginPath(); x.moveTo(-10, -9); x.quadraticCurveTo(-2, -16, 6, -9); x.quadraticCurveTo(-2, -10.5, -10, -8); x.fill(); // the lid, low
  x.fillStyle = PAL.hide; x.beginPath(); x.moveTo(-10, -10); x.quadraticCurveTo(-2, -17, 6, -10); x.quadraticCurveTo(-2, -13, -10, -10); x.fill();
  speck(x, r, -10, -15, 6, -3, 16, PAL.frost); drip(x, -4, -4, 9, PAL.bloodD, 1.1); // it has been weeping, and it froze
  // the ear, laid back
  x.fillStyle = PAL.hideD; x.beginPath(); x.moveTo(18, -20); x.quadraticCurveTo(34, -34, 44, -30); x.quadraticCurveTo(36, -20, 24, -14); x.fill();
  x.fillStyle = '#3b2018'; x.beginPath(); x.moveTo(22, -19); x.quadraticCurveTo(33, -29, 40, -29); x.quadraticCurveTo(33, -22, 24, -16); x.fill();
  // the bridle: a noseband and a cheek strap, cracked leather, a brass ring at the join and the bells under the jaw
  const strap = (lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(-30, -11); x.quadraticCurveTo(-34, 6, -30, 21); x.moveTo(-31, 5); x.quadraticCurveTo(-12, 3, 8, 4); x.lineTo(18, -16); x.stroke(); };
  strap(3, '#1b120c'); strap(1, '#3a2a1c');
  x.strokeStyle = PAL.gilt; x.lineWidth = 1.2; ell(x, 8, 4, 2.6, 2.6); x.stroke();
  for (let i = 0; i < 4; i++) { const bx = -28 + i * 7, by = 27 + (i & 1) * 2; x.strokeStyle = '#1b120c'; x.lineWidth = .8; x.beginPath(); x.moveTo(bx, 21); x.lineTo(bx, by - 2); x.stroke(); x.fillStyle = PAL.giltD; ell(x, bx, by, 2.6, 2.6); x.fill(); x.fillStyle = PAL.gilt; ell(x, bx - .6, by - .6, 1.6, 1.6); x.fill(); x.fillStyle = '#0c0805'; x.fillRect(bx - 1, by + .8, 2, .8); }
  return c;
}

/** one antler: the main beam sweeping back and up and hooking forward at the top, tines off its front, a brow
 *  shovel reaching out over the face; bone gone yellow, the velvet hanging off it in bloody strips */
function antler(x, r, x0, y0, sgn, sc) {
  const P = (dx, dy) => [x0 + dx * sgn * sc, y0 + dy * sc];
  const beam = [P(0, 0), P(10, -16), P(22, -34), P(26, -52), P(18, -70), P(6, -80)];
  const tines = [[1, -26, -8], [2, -16, -14], [3, -18, -12], [4, -14, -6], [4, 8, -10], [5, -8, -4]];
  for (const pass of [0, 1]) {
    x.strokeStyle = pass ? PAL.antler : PAL.antlerD; x.lineWidth = (pass ? 3 : 5) * sc; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(beam[0][0], beam[0][1]);
    for (let i = 1; i < beam.length - 1; i++) x.quadraticCurveTo(beam[i][0], beam[i][1], (beam[i][0] + beam[i + 1][0]) / 2, (beam[i][1] + beam[i + 1][1]) / 2);
    x.lineTo(beam[beam.length - 1][0], beam[beam.length - 1][1]); x.stroke();
    x.lineWidth = (pass ? 2 : 3.4) * sc;
    for (const [i, dx, dy] of tines) { const [a, b] = beam[i], c2 = a + dx * sgn * sc, d = b + dy * sc; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c2) / 2, (b + d) / 2 + 3 * sc, c2, d); x.stroke(); }
    // the brow shovel: out over the face, palmate, notched
    const [s0, s1] = P(1, -4), [e0, e1] = P(-22, -12);
    x.lineWidth = (pass ? 3.4 : 5) * sc; x.beginPath(); x.moveTo(s0, s1); x.quadraticCurveTo((s0 + e0) / 2, s1 - 6 * sc, e0, e1); x.stroke();
  }
  // the velvet, shedding: dark strips hanging off the beam, wet red at their roots
  for (let i = 0; i < 9; i++) {
    const k = 1 + Math.floor(r() * 4), [bx, by] = beam[k], len = (6 + r() * 14) * sc;
    x.strokeStyle = r() < .5 ? '#4a2a22' : '#3a1414'; x.lineWidth = 1.4 + r();
    x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + (r() - .5) * 4, by + len * .6, bx + (r() - .5) * 6, by + len); x.stroke();
    x.fillStyle = PAL.blood; ell(x, bx, by, 1.3, 1.3); x.fill();
  }
}
function bakeAntlers() {
  const { c, x } = layer(140 * S, 160 * S), r = seeded(80);
  x.scale(S, S); x.translate(OX, OY);
  antler(x, r, 18, -22, 1, .92); // the far one, darker
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(-OX, -OY, 140, 160); x.globalCompositeOperation = 'source-over';
  antler(x, r, 6, -22, 1, 1); // the near one
  return c;
}

function build() { if (!L) L = { head: bakeHead(false), head2: bakeHead(true), ant: bakeAntlers() }; }
function put(c, cv, ox, oy, rot = 0, px = 0, py = 0) {
  c.save(); c.translate(px, py); if (rot) c.rotate(rot); c.translate(-px, -py); c.scale(1 / S, 1 / S); c.drawImage(cv, -ox * S, -oy * S); c.restore();
}

/** how bright the nose is now, 0..1: a slow sick pulse at rest, climbing through every tell, guttering as it dies */
function noseK(e) {
  const t = e.t2 || 0, w = e.wt || 0, st = e.st;
  if (st === 'dying') return Math.max(0, 1 - w / 90) * (((t >> 2) & 1) ? 1 : .4);
  let k = .35 + .12 * Math.sin(t * .07);
  if (st === 'beam') k = w < RD.beamT ? .4 + .6 * (w / RD.beamT) : 1;
  else if (st === 'flare') k = .3 + .7 * Math.max(0, Math.sin((w / RD.blinkT) * Math.PI * 3)) ** 2;
  else if (st === 'antler' || st === 'herd') k = .5;
  return k;
}

function draw(c, e) {
  build();
  const Z = RD.z, t = e.t2 || 0, w = e.wt || 0, st = e.st, dk = st === 'dying' ? Math.min(1, w / RD.dieF) : 0;
  const toss = st === 'antler' ? -.22 * Math.sin(Math.min(1, w / RD.antlerT) * Math.PI * .5) : 0;
  const sway = Math.sin(t * .019) * .05 + dk * .5 + toss * .4;
  c.save();
  c.scale(Z, Z); c.rotate(sway);
  put(c, L.ant, OX, OY, toss, 10, -22);
  put(c, e.ph ? L.head2 : L.head, OX, OY);
  // the nose: swollen and raw, crusted at its edge, the light coming up through it from inside
  const k = noseK(e), nx = RD.nose[0], ny = RD.nose[1];
  c.fillStyle = '#2a0406'; c.beginPath(); c.moveTo(nx - 8, ny - 2); c.quadraticCurveTo(nx - 8, ny - 8, nx - 1, ny - 7.5); c.quadraticCurveTo(nx + 7, ny - 7, nx + 7.5, ny - 1); c.quadraticCurveTo(nx + 8, ny + 6, nx + 1, ny + 7); c.quadraticCurveTo(nx - 7, ny + 7.5, nx - 8, ny - 2); c.fill();
  c.fillStyle = `rgb(${90 + 120 * k | 0},${8 + 26 * k | 0},${14 + 12 * k | 0})`; ell(c, nx - .3, ny, 6.2, 5.8); c.fill();
  c.fillStyle = `rgba(255,${110 + 90 * k | 0},${70 + 60 * k | 0},${.25 + .65 * k})`; ell(c, nx - .8, ny + .4, 3.2 + 1.4 * k, 2.8 + 1.2 * k); c.fill(); // the light in it
  c.fillStyle = 'rgba(40,4,8,.55)'; ell(c, nx - 4, ny - 3, 1.6, 1.2); c.fill(); ell(c, nx + 3.5, ny + 2.5, 1.8, 1.3); c.fill(); ell(c, nx + 2, ny - 4, 1.1, .9); c.fill(); // where it has gone bad
  c.fillStyle = '#4a3a30'; for (let i = 0; i < 6; i++) { const q = i * 1.1 + .4; c.fillRect(nx + Math.cos(q) * 7 - .6, ny + Math.sin(q) * 6.6 - .6, 1.4, 1.2); } // the crust round it
  c.restore();
  // its light, on the low-res canvas in game px (glow and light are screen-space)
  const ox = Math.cos(sway) * nx * Z - Math.sin(sway) * ny * Z, oy = Math.sin(sway) * nx * Z + Math.cos(sway) * ny * Z;
  c.globalCompositeOperation = 'lighter';
  glow(ox, oy, 10 + 22 * k, '255,40,30', .25 + .5 * k);
  c.globalCompositeOperation = 'source-over';
}

const DASH = [5, 4], SOLID = [];
function under(e) {
  const st = e.st, w = e.wt || 0, Z = RD.z;
  if (st === 'beam' && w < RD.beamT + RD.beamF) {
    const nx = e.x + RD.nose[0] * Z, ny = e.y + RD.nose[1] * Z, a = Math.atan2(e.ay - ny, e.ax - nx), lock = w > RD.beamT - 16, k = Math.min(1, w / RD.beamT);
    ctx.save(); ctx.setLineDash(lock ? SOLID : DASH); ctx.lineWidth = lock ? 2 : 1;
    ctx.strokeStyle = w >= RD.beamT ? 'rgba(255,60,40,.35)' : lock ? 'rgba(255,70,50,.9)' : `rgba(255,90,70,${.3 + .4 * k})`;
    ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx + Math.cos(a) * 560, ny + Math.sin(a) * 560); ctx.stroke(); ctx.restore();
  }
  const k = noseK(e);
  light(e.x + RD.nose[0] * Z, e.y + RD.nose[1] * Z, 60 + 70 * k, .5 + .4 * k);
  light(e.x, e.y - 10, 80, .45);
}

export default { draw, under, warm: () => (build(), false), built: () => !!L, drop: () => { L = null; } };
