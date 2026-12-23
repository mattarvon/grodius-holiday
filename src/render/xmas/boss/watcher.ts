// @ts-nocheck
// HOLIDAY GRODIUS: THE WATCHER has dragged a strand of the crew's lights out with it, snagged in its trailing optic nerves:
// a short run of dark wire and four bulbs swimming behind the ball with the nerves (it flies left, so behind is +x).
// The ball itself is left alone: the eye, its blink tell and the muzzle flash read exactly as before (the hi-res eye is
// queued over this layer anyway, render/watcher.ts).
import { $ } from '../../../state';
import { lightsAt, strand } from './kit';

export function overWatcher(c, e) {
  if (e.dead) return;
  const r = e.r || 15, sw = $.T * (e.st === 'tel' ? .16 : .07);
  const x0 = r * .6, y0 = 3, x1 = r + 30 + Math.sin(sw * .8) * 4, y1 = 9 + Math.sin(sw * 1.1) * 5;
  lightsAt(e.x, e.y, 2);
  strand(c, x0, y0, r + 14, 15 + Math.sin(sw) * 6, x1, y1, 4, 61, .85, Math.sin(sw) * .2, 1.4, .25, 1.9);
}
