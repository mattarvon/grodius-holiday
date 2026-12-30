// @ts-nocheck
// HOLIDAY GRODIUS: THE KEEPSAKE. The doll head's holiday is what comes out of it (enemies/boss/keepsake.ts: a strand of
// lights from its nose, presents from its eyes), so the dressing is what is left of the strand it swallowed: a run of the
// crew's old bulbs hanging out of its right nostril, down over the lip and the chin and off onto the floor, and a grey
// garland round the base of its neck. Drawn in the head's own frame (it rocks with it). The crown, the wound, both eyes,
// the crier and the rocker are never covered; the lit bulbs are only ever red, amber or white (never the enemy green).
import { $ } from '../../../state';
import { garland, lightsAt, strand } from './kit';

export function overKeepsake(c, e) {
  if (e.dead || (e.st === 'dying' && e.th > .7)) return; // tipped onto its side: the die frames carry it
  const t = $.T, sw = Math.sin(t * .05) * 2, fl = e.st === 'wail' || e.st === 'mama' ? .55 + .45 * (((t >> 2) & 1)) : 1;
  c.save(); c.rotate(e.th || 0);
  lightsAt(e.x, e.y, 3);
  strand(c, 5, 18, 9 + sw, 44, 30, 40 + sw, 4, 20, fl, Math.sin(t * .04) * .15, 1.3, .08, 2.6);
  strand(c, 30, 40 + sw, 44, 60, 64, 50, 3, 44, fl * .9, 0, 1.3, .25, 2.4);
  garland(c, -36, 34, -4, 50, 24, 42, 14, t, 5, .9);
  c.restore();
}
