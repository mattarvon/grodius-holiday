// @ts-nocheck
// SAINT NICK's things, the look (HOLIDAY GRODIUS; sim enemies/boss/_santakit.ts, sizes enemies/boss/_xmas.ts SN). The one
// place their art goes. Each draws a sprite strip from src/sprites/xmas/ when the file is there, else a plain placeholder
// shape. Strips are named as every other one is (src/sprites.ts): <name>@<frames>.png, equal frames side by side, already
// scaled to in-game px, centred on the hitbox. Drop a file in and it is used; no code change:
//   reindeer-gallop   the run, FACING LEFT (toward the ship), looped. Rudolph uses it too, scaled up as he comes forward
//   reindeer-explode  frame 0 is the ringed carcass, held through the tell; the rest play from the blast. Centred
//   tree              TIP LEFT, looped            tree-burst   once, where it burst
//   present           a parcel, looped            present-burst  once, where it burst
//   ornament          an ornament, looped, in the air and on the floor
//   candy-shard       a tree's needle: a splinter of candy cane, its point to the right
// SAINT NICK himself is santa-*.png and sleigh*.png there (render/gross/boss/santa.ts). Sources: CREDITS.md.
// Hitboxes: reindeer and tree r 11, parcels and ornaments r 4. The lanes, rings, fuses and Rudolph's light are drawn here
// whatever the art is: they are the tells. Render only: motion from e.t / $.T, no RNG.
import { $ } from '../../state';
import { HOLIDAY } from '../../holiday/flag';
import { TAU, ctx } from '../../core';
import { SPR, spr, sprAt, sprN, sprReady } from '../../sprites';
import { SN } from '../../enemies/boss/_xmas';
import { glow, light } from '../util';
import { hatch } from '../colmark';

const URLS = import.meta.glob('../../sprites/xmas/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
// into the shared table under xmas/<name>, so spr() draws them; the regular page fetches none of it
if (HOLIDAY) for (const [p, u] of Object.entries(URLS)) {
  const m = p.match(/\/([^/@]+)(?:@(\d+))?\.png$/), img = new Image(), s = (SPR['xmas/' + m[1]] = { img, n: +(m[2] || 1), fw: 0, fh: 0 });
  img.onload = () => { s.fw = img.width / s.n; s.fh = img.height; };
  img.src = u;
}
const FPS = 14; // the looped strips' rate
const NX = -42, NY = -1; // the reindeer strip's muzzle from its centre: where Rudolph's nose goes

/** a reindeer at the origin, facing left: t its clock, nose lit for Rudolph */
function deerBody(c, t, s, nose) {
  if (!spr(c, 'xmas/reindeer-gallop', sprAt(t, FPS), 0, 0, { s })) {
    const k = Math.sin(t * .4) * 5;
    c.save(); c.scale(s, s); c.strokeStyle = '#d9cfb4'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, -2); c.lineTo(10, -1); // the spine
    for (let i = -6; i <= 6; i += 4) { c.moveTo(i, -2); c.lineTo(i - 1, 5); } // ribs
    c.moveTo(-8, 0); c.lineTo(-11 - k, 11); c.moveTo(-5, 0); c.lineTo(-5 + k, 11); c.moveTo(8, 0); c.lineTo(5 - k, 11); c.moveTo(10, 0); c.lineTo(13 + k, 11); // legs
    c.moveTo(-9, -2); c.lineTo(-14, -9); c.lineTo(-20, -7); // the neck and skull
    c.moveTo(-14, -9); c.lineTo(-11, -18); c.lineTo(-7, -21); c.moveTo(-12, -15); c.lineTo(-16, -19); c.stroke(); // antlers
    c.restore();
  }
  if (nose) { c.fillStyle = '#ff2a1e'; c.beginPath(); c.arc(NX * s, NY * s, 3.4 * s, 0, TAU); c.fill(); c.fillStyle = '#ffd0c0'; c.fillRect((NX - 1.4) * s, (NY - 1.6) * s, 1.2, 1.2); }
}
/** the blast's ring at its true radius: dashed while there is time, solid and filling for the last third. k: 0..1 */
function ringMark(c, x, y, r, k) {
  const hot = k > .66;
  c.save();
  c.fillStyle = `rgba(255,60,40,${.06 + .2 * k})`; c.beginPath(); c.arc(x, y, r * k, 0, TAU); c.fill();
  c.strokeStyle = hot ? '#ff6e50' : 'rgba(255,150,90,.8)'; c.lineWidth = hot ? 2 : 1.4; c.setLineDash(hot ? [] : [5, 4]);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.restore();
}

/** kind xdeer, in its own frame (render/xmas/hooks.ts): the animal, the fuse behind it, the ring for its last blastT frames */
export function drawDeer(c, e) {
  const left = Math.max(0, e.fuse - e.t), k = 1 - left / SN.blastT;
  if (k > 0) ringMark(c, 0, 0, SN.deerR, k);
  deerBody(c, e.t, 1);
  const n = 16 * left / e.fuse; // the fuse: what is left of it, its end burning
  c.strokeStyle = '#6a5a44'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(14, -9); c.lineTo(14 + n, -14); c.stroke();
  c.fillStyle = ($.T >> 1) & 1 ? '#fff2b0' : '#ff9a30'; c.beginPath(); c.arc(14 + n, -14, 2.2, 0, TAU); c.fill();
}
/** kind xtree: tip first, its lane still ruled ahead of it; it shakes once it is about to burst */
export function drawTree(c, e) {
  const k = Math.min(1, (e.pt || 0) / SN.blastT), sh = k ? Math.sin(e.t * 1.7) * 2 * k : 0;
  c.strokeStyle = 'rgba(255,110,80,.35)'; c.lineWidth = 1; c.setLineDash([4, 5]);
  c.beginPath(); c.moveTo(-24, 0); c.lineTo(-e.x, 0); c.stroke(); c.setLineDash([]);
  if (k) { c.strokeStyle = `rgba(255,150,90,${.3 + .6 * k})`; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 24 - 8 * k, 0, TAU); c.stroke(); }
  if (spr(c, 'xmas/tree', sprAt(e.t, FPS), 0, sh)) return;
  c.save(); c.translate(0, sh);
  c.fillStyle = '#4a3222'; c.fillRect(13, -2, 7, 4);
  for (const [x, h, col] of [[14, 11, '#1f3d22'], [6, 9, '#2a5230'], [-3, 7, '#356a3a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 17, 0); c.lineTo(x, -h); c.lineTo(x, h); c.fill(); }
  c.fillStyle = '#ffd86a'; c.fillRect(-22, -2, 4, 4);
  for (let i = 0; i < 4; i++) { c.fillStyle = (e.t >> 3) % 4 === i ? '#ff5040' : '#8a2a20'; c.fillRect(-8 + i * 6, (i & 1 ? 1 : -1) * (2 + i), 2, 2); }
  c.restore();
}

/** a parcel or an ornament in the air (render/xmas/shots.ts asks first): false when it has no strip and no placeholder here */
export function drawThrown(s) {
  if (s.xm === 'gift') return spr(ctx, 'xmas/present', sprAt(s.t, FPS), s.x, s.y, sprN('xmas/present') > 1 ? {} : { rot: s.t * .09 });
  if (s.xm === 'orn') { ornament(s.x, s.y, s.t); return true; }
  if (s.xm === 'needle') return needle(s);
  return false;
}
/** a splinter of candy cane, point first, on an enemy-green edge: it is a shot, and has to read as one */
function needle(s) {
  if (!sprReady('xmas/candy-shard')) return false;
  const a = Math.atan2(s.vy, s.vx);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
  ctx.fillStyle = '#8fe01e'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#050800'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.6, 0, 0, TAU); ctx.fill();
  ctx.restore();
  return spr(ctx, 'xmas/candy-shard', 0, s.x, s.y, { rot: a, s: .85 });
}
function ornament(x, y, t) {
  if (spr(ctx, 'xmas/ornament', sprAt(t, FPS), x, y)) return;
  ctx.fillStyle = '#050800'; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a81e1e'; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8fe01e'; ctx.fillRect(x - 5, y - .8, 10, 1.6); // enemy green, as the parcels' ribbon
  ctx.fillStyle = '#d8c078'; ctx.fillRect(x - 1.5, y - 7.5, 3, 2.5);
}

/** a burst's strip, played once from the sim frame b.t (0: none yet) */
function burstStrip(k, b) {
  if (!(b.t > 0) || !sprReady(k)) return;
  const f = Math.floor(($.G.t - b.t) * FPS * 1.5 / 60);
  if (f >= 0 && f < sprN(k)) spr(ctx, k, f, b.x, b.y);
}
/** a marked lane at height y from the left edge to x1, hw half high: hatched, its edges ruled; still and solid once locked */
function lane(y, hw, x1, k, lock) {
  ctx.save();
  ctx.save(); ctx.beginPath(); ctx.rect(0, y - hw, x1, 2 * hw); ctx.clip();
  ctx.strokeStyle = `rgba(255,120,60,${.2 + .3 * k})`; ctx.lineWidth = 1.5; hatch(0, y - hw, x1, y + hw, 8, lock ? 0 : $.T * .5); ctx.restore();
  ctx.strokeStyle = lock ? '#ff6e50' : 'rgba(255,110,80,.55)'; ctx.lineWidth = lock ? 2 : 1.4;
  ctx.beginPath(); ctx.moveTo(0, y - hw); ctx.lineTo(x1, y - hw); ctx.moveTo(0, y + hw); ctx.lineTo(x1, y + hw); ctx.stroke();
  ctx.restore();
}
/** Rudolph: the lane in his nose's red light, then him, larger the nearer he comes */
function rudolph(r) {
  const w = Math.min(1, r.t / SN.ruTell), run = r.t >= SN.ruTell, hw = SN.ruHw;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = `rgba(255,30,20,${(run ? .22 : .07 + .15 * w) * (run ? 1 : .8 + .2 * Math.sin(r.t * .5))})`;
  ctx.fillRect(0, r.y - hw, run ? Math.max(0, r.x) : 480, 2 * hw);
  ctx.restore();
  ctx.save(); ctx.strokeStyle = `rgba(255,70,50,${.4 + .5 * w})`; ctx.lineWidth = 1.5; ctx.setLineDash(run ? [] : [8, 5]);
  ctx.beginPath(); ctx.moveTo(0, r.y - hw); ctx.lineTo(480, r.y - hw); ctx.moveTo(0, r.y + hw); ctx.lineTo(480, r.y + hw); ctx.stroke(); ctx.restore();
  // before the run he is only a light, far off at the lane's end
  const s = run ? .6 + .6 * Math.min(1, (520 - r.x) / 440) : .4, x = run ? r.x : 474, nx = x + NX * s, ny = r.y + NY * s;
  if (run) { ctx.save(); ctx.translate(x, r.y); deerBody(ctx, r.t * 1.6, s, true); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(nx, ny, run ? 26 * s : 8 + 20 * w, '255,40,30', .5 + .4 * w); ctx.restore();
  light(nx, ny, run ? 90 : 30 + 50 * w, .8);
}

/** under his body (render/gross/boss/santa.ts under): the lanes, the blasts, Rudolph */
export function drawSantaKit(e) {
  if (!e.bl) return;
  if (e.st === 'deer' || e.st === 'tree') {
    const T = e.st === 'deer' ? SN.deerT : SN.treeT, k = Math.min(1, e.wt / T), lock = e.wt > T - SN.laneLock, hw = 14;
    lane(e.ly, hw, e.x - 56, k, lock);
    if (e.st === 'tree' && SN.treeLanes[e.ph] > 1) lane(e.ly2, hw, e.x - 56, k, lock);
  }
  if (e.ru.t > 0) rudolph(e.ru);
  for (const q of e.bl) {
    if (q.t < 0) continue;
    const go = q.t - SN.blastT, key = 'xmas/reindeer-explode', orn = q.k === 'orn';
    if (go < 0) { // the tell: what is about to go off, in its ring
      ringMark(ctx, q.x, q.y, q.r, q.t / SN.blastT);
      if (orn) ornament(q.x, q.y, 0);
      else if (!spr(ctx, key, 0, q.x, q.y)) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(-.5); ctx.globalAlpha = .75; deerBody(ctx, 0, 1); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(q.x, q.y, 6 + 14 * q.t / SN.blastT, '255,120,40', .7); ctx.restore();
      continue;
    }
    const k = Math.min(1, go / SN.blastEnd); // the blast, then its fade
    if (!orn && sprReady(key)) spr(ctx, key, Math.min(sprN(key) - 1, 1 + Math.floor(k * (sprN(key) - 1))), q.x, q.y);
    else if (k < 1) {
      ctx.save(); ctx.globalAlpha = 1 - k;
      ctx.fillStyle = go < 5 ? '#fff0c8' : '#ff8a3a'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (go < 5 ? 1 : 1 - .5 * k), 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a2010'; ctx.lineWidth = 4 * (1 - k); ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 + .2 * k), 0, TAU); ctx.stroke();
      ctx.restore();
    }
    light(q.x, q.y, q.r * 2, 1 - k);
  }
  burstStrip('xmas/tree-burst', e.tb); // the last tree to burst, and the last parcels
  for (const b of e.gb) burstStrip('xmas/present-burst', b);
}
