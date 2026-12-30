// @ts-nocheck
// HOLIDAY GRODIUS enemy-fire looks (render/hud.ts drawEShots asks first). The rule they keep: enemy fire is the toxic
// green family, outlined, glowing no more than 1.6x its core (G3 fairness), so a parcel or a lump of coal still reads as
// a shot first. Only the silhouette changes; the hitbox is the shot's own r. Render only: $.T for motion, no RNG.
import { $ } from '../../state';
import { ctx } from '../../core';
import { drawThrown } from './santakit';

/** draw s if it is a holiday shot (s.xm); false for every other shot */
export function drawXmShot(s): boolean {
  const k = s.xm;
  if (drawThrown(s)) return true; // an ornament, or a parcel with its own strip
  if (k === 'gift') { // a sodden parcel, tumbling: dark wrap, the ribbon in enemy green
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * .09);
    ctx.fillStyle = '#050800'; ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#3a1a14'; ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#8fe01e'; ctx.fillRect(-1, -4, 2, 8); ctx.fillRect(-4, -1, 8, 2);
    ctx.fillStyle = '#e8ffb0'; ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    return true;
  }
  if (k === 'bulb') { bulb(s); return true; }
  if (k === 'coal') { // a lump of coal burning green at its cracks
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * .05);
    ctx.fillStyle = '#050800'; ctx.beginPath(); ctx.moveTo(-3.6, -2); ctx.lineTo(-1, -3.8); ctx.lineTo(3, -2.8); ctx.lineTo(3.8, 1.4); ctx.lineTo(.8, 3.6); ctx.lineTo(-3.2, 2.4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = (($.T >> 2) & 1) ? '#b6ff3a' : '#8fe01e'; ctx.lineWidth = .9;
    ctx.beginPath(); ctx.moveTo(-2, -1); ctx.lineTo(.5, .4); ctx.lineTo(2, -1.4); ctx.moveTo(.5, .4); ctx.lineTo(0, 2.4); ctx.stroke();
    ctx.restore();
    return true;
  }
  return false;
}

// THE KEEPSAKE's lights (enemies/boss/keepsake.ts xLights): an old outdoor strand, thick glass on a dark wire, blown out
// of its nose. The glass is the only colour; the outline and the shared green glow under it keep it an enemy shot
const GLASS = ['#c8102e', '#1f9a45', '#e0a030', '#2f62d8'], LIT = ['#ff8a8a', '#9dffa8', '#ffe39a', '#a9c4ff'];
function bulb(s) {
  const a = Math.atan2(s.vy, s.vx), ca = Math.cos(a), sa = Math.sin(a);
  const b = s.nb;
  if (b && b !== s && b.t === s.t && b.xm === 'bulb') { // the wire to the next bulb, while both still fly (a removed shot stops ageing)
    const dx = b.x - s.x, dy = b.y - s.y;
    if (dx * dx + dy * dy < 90 * 90) {
      const bx = b.x - Math.cos(Math.atan2(b.vy, b.vx)) * 2.6, by = b.y - Math.sin(Math.atan2(b.vy, b.vx)) * 2.6;
      ctx.strokeStyle = '#0a1608'; ctx.lineWidth = .9;
      ctx.beginPath(); ctx.moveTo(s.x - ca * 2.6, s.y - sa * 2.6);
      ctx.quadraticCurveTo((s.x + bx) / 2, (s.y + by) / 2 + 3, bx, by); ctx.stroke();
    }
  }
  const on = ((($.T >> 3) + s.xc) & 3) !== 0; // a chaser: one bulb in four dims in turn
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
  ctx.fillStyle = '#050800'; ctx.beginPath(); ctx.ellipse(.6, 0, 3.4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = on ? GLASS[s.xc] : '#2a1a14'; ctx.beginPath(); ctx.ellipse(.7, 0, 2.6, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  if (on) { ctx.fillStyle = LIT[s.xc]; ctx.fillRect(.4, -.9, 1.6, 1); }
  ctx.fillStyle = '#4a5a3a'; ctx.fillRect(-3, -1.3, 1.8, 2.6); // the socket, toward where it came from
  ctx.restore();
}
