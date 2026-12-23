// @ts-nocheck
// HOLIDAY GRODIUS: THE MAW (and its acid / mucus variants) has been feeding on the crew's Christmas. A strand of lights is
// caught in the lip of the disc, wound through the teeth and trailing out of the bottom of the mouth with its plug still on;
// a second strand is snagged over the dorsal ridge; two baubles are pushed into the gum ring, cracked; tinsel hangs grey off
// the spines and the belly with the drool; a pine wreath is hooked on a rear fin, half of it digested away.
// The disc face (where update.ts seats the eyes, x -19..-3, |y| < 19) and the throat (-14, 0: the retch tell's glow) stay
// clear: the dressing sits on the rim, the ridge and the tail. Follows the retch shudder exactly as gross/maw.ts computes it.
import { hash } from '../../../core';
import { bauble, bulb, garland, h01, lightsAt, setBulb, strand, wire, wreath } from './kit';

export function overMaw(c, e) {
  if (e.dead || e.hp <= 0) return;
  const t = e.t, j = e.jaw || 0, cyc = e.jcy ?? t % 130, tel = cyc >= 78 && cyc < 100 ? (cyc - 78) / 22 : 0;
  const sh = tel * tel * 1.2;
  c.save();
  if (sh) c.translate(Math.round((hash(t * 1.7) - .5) * sh * 2) * .5, Math.round((hash(t * 2.3 + 5) - .5) * sh * 2) * .5);
  const sn = e.biome === 'snot', w = e.wounded ? (e.hp / e.max > .22 ? 1 : 2) : 0;
  const lit = sn ? .6 : 1; // under the slime sheet the glass is glazed over
  lightsAt(e.x, e.y, 6); // the first six lit bulbs also light the stage's dark round it
  // ---- the dorsal strand, snagged over the ridge and sagging down the flank (behind the tinsel) ----
  const bob = Math.sin(t * .05) * 1.2;
  strand(c, -2, -23, 12, -12 + bob, 27, -15, 4, 3, lit, 0, 1.6, .25, 2.4);
  // ---- the rim strand: wound round the lip from the top of the disc to the bottom, through the teeth ----
  const open = j * 2.2;
  wire(c, -15, -24 - open * .4, -38 - open, -2, -16, 24 + open * .4, 1.7);
  setBulb(2.3);
  for (let i = 0; i < 5; i++) {
    const u = (i + .5) / 5, v = 1 - u, x = v * v * -15 + 2 * v * u * (-38 - open) + u * u * -16, y = v * v * (-24 - open * .4) + 2 * v * u * -2 + u * u * (24 + open * .4);
    const k = h01(31 + i);
    bulb(c, x, y, Math.PI + (k - .5) * 1.2, i + 1, k < .25 ? 0 : lit * (.75 + .25 * Math.sin(t * .04 + i)), i === 3);
  }
  // ---- out of the bottom of the mouth: the strand's tail, hanging and swinging, the plug on the end ----
  const sw = Math.sin(t * .045) * 4 + (tel ? (hash(t * .9) - .5) * 3 * tel : 0);
  strand(c, -16, 24 + open * .4, -18 + sw * .4, 36, -12 + sw, 46, 3, 11, lit * .9, sw * .04, 1.5, .25, 2.3);
  c.fillStyle = '#1a1c16'; c.fillRect(-13.5 + sw, 46, 3, 3.4); // the plug
  c.fillStyle = '#7d7a64'; c.fillRect(-13 + sw, 49.4, .8, 1.8); c.fillRect(-11.4 + sw, 49.4, .8, 1.8); // its prongs
  // ---- the baubles pushed into the gum ring, cracked ----
  bauble(c, -27, -10, 5, 0, true, -.4);
  bauble(c, -25, 13, 4.6, 3, true, .5);
  // more, caught on the ridge, the flank and the tail: never on the disc face where the eyes are
  bauble(c, 5, -17 + bob * .5, 4.4, 3, false, Math.sin(t * .04) * .2);
  bauble(c, 20, -9 + bob * .4, 4.6, 1, true, Math.sin(t * .04 + 1) * .2);
  bauble(c, 31, 1, 4, 2, false, .3);
  bauble(c, -12 + sw, 52, 3.6, 0, false, sw * .05);
  // ---- a tinsel garland snagged on the spines along the ridge, sagging down the flank; frizz under the belly ----
  garland(c, -12, -25, 8, -14 + bob * .5, 30, -6, 26, t, 1, 1);
  garland(c, -8, 20, 4 + Math.sin(t * .04) * 1.5, 33 + w * 2, 17, 18, 18, t, 5, .9);
  // ---- the wreath, hooked on a rear fin, half digested ----
  wreath(c, 26, 17 + Math.sin(t * .03) * .6, 20, .35);
  c.restore();
}
