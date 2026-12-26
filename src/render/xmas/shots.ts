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
