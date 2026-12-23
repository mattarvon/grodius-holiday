// @ts-nocheck
// HOLIDAY GRODIUS paint kit: the procedural brushes the mode's art bakes with (bosses, reskins, the title lights).
// Everything bakes into offscreen canvases once (engine-code.md: no per-frame paths or gradients per entity), from a
// seeded generator, so a rebuilt piece is the same art and no render code touches Math.random or the sim's R
// (rng-split.test.ts). Palette: the game's own, cold and dirty. Christmas red here is old blood and wet felt, never
// a clean primary; white is yellowed fur, frost and bone.
/** a seeded 0..1 generator (mulberry32) */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const PAL = {
  felt: '#5e0c10', feltD: '#330608', feltL: '#86181a', feltHi: '#a8302a',
  fur: '#c9bfa2', furD: '#857a62', furDD: '#4d4536',
  rot: '#7d8466', rotD: '#4b5140', rotL: '#a3a684', bruise: '#5a3a4c', bruiseD: '#33202c',
  blood: '#8a0c14', bloodD: '#45050a', bloodL: '#c21a1e', clot: '#2a0406',
  bone: '#d8cfb4', boneD: '#9a8f72', tooth: '#c9b98a',
  wood: '#3b2418', woodD: '#1e110b', woodL: '#5e3a24', gilt: '#8a7434', giltD: '#4a3d1a',
  sack: '#5a4a36', sackD: '#2e251a', sackL: '#7b684c',
  frost: '#cfe4f0', ice: '#9cc4dc', iron: '#2a2e33', ironL: '#5b636c',
  hide: '#5a3d28', hideD: '#2d1e13', hideL: '#7d5a3c', antler: '#b4a07c', antlerD: '#6e5c40',
};
/** a canvas w x h with its 2D context, smoothing on */
export function layer(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  return { c, x };
}
/** an ellipse path */
export function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, Math.PI * 2); }
/** fill the current clip with n soft blotches of col (mottling: rot, stains, frost) */
export function blotch(c, r, x0, y0, x1, y1, n, col, rmin, rmax, a = 1) {
  c.save(); c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    c.globalAlpha = a * (.35 + .65 * r());
    ell(c, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), rmin + r() * (rmax - rmin), rmin + r() * (rmax - rmin), r() * 3);
    c.fill();
  }
  c.restore();
}
/** n short strands from inside the clip (fur, hair, beard): lines of len px angled about a, in col */
export function strands(c, r, x0, y0, x1, y1, n, col, len, a, spread = .5, lw = .8) {
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), q = a + (r() - .5) * spread, l = len * (.5 + r());
    const bx = x + Math.cos(q) * l * .5 + (r() - .5) * 2, by = y + Math.sin(q) * l * .5;
    c.moveTo(x, y); c.quadraticCurveTo(bx, by, x + Math.cos(q) * l, y + Math.sin(q) * l);
  }
  c.stroke(); c.restore();
}
/** a dark drip run down from (x, y): a tapering line len px long with a bead at the end */
export function drip(c, x, y, len, col, w = 1.4) {
  c.save(); c.fillStyle = col;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w * .2, y + len); c.lineTo(x - w * .2, y + len); c.fill();
  ell(c, x, y + len, w * .7, w * .9); c.fill(); c.restore();
}
/** a soft radial shade: dark rim, lit from the upper left (the house light) */
export function shade(c, x, y, rx, ry, lit = .22, dark = .55) {
  const g = c.createRadialGradient(x - rx * .35, y - ry * .4, 1, x, y, Math.max(rx, ry) * 1.05);
  g.addColorStop(0, `rgba(255,240,220,${lit})`); g.addColorStop(.55, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${dark})`);
  c.fillStyle = g; c.fill();
}
/** speckle n single pixels of col inside the clip (grain, frost glitter, flies) */
export function speck(c, r, x0, y0, x1, y1, n, col, s = 1) {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) c.fillRect(Math.floor(x0 + r() * (x1 - x0)), Math.floor(y0 + r() * (y1 - y0)), s, s);
}
