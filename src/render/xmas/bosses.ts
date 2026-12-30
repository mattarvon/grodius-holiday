// @ts-nocheck
// HOLIDAY GRODIUS stage bosses: the MERIDIAN crew's Christmas, swallowed by the things that ate the crew. Read through
// render/xmas/hooks.ts (HOLIDAY only): rep = replacement draws by kind, over = dressing drawn over the kind's own art in its
// local frame and under its hit flash. Every tell, weak point and beam line keeps its read: the dressing sits off them.
//   maw      lights through the teeth, baubles in the gums, tinsel, a half-digested wreath (./boss/maw.ts)
//   crux     THE BLOAT wrapped like a present, the paper split by the swelling (./boss/bloat.ts)
//   butcher  the carcass hung with lights and a stocking on the hook (./boss/butcher.ts)
//   watcher  a strand of lights caught in its trailing nerves (./boss/watcher.ts)
//   keepsake  THE KEEPSAKE: the strand it fires from its nose hangs out of its nostril, a garland round its neck (./boss/keepsake.ts)
//   the Drive  its chamber hung with strands pulled taut toward it as it turns, frost on the shoulder blades, a stocking
//              caught on the wheel (./boss/drive.ts)
import { overMaw } from './boss/maw';
import { overBloat } from './boss/bloat';
import { overButcher } from './boss/butcher';
import { overWatcher } from './boss/watcher';
import { driveDress } from './boss/drive';
import { overKeepsake } from './boss/keepsake';

export const BOSS_X = {
  rep: {},
  over: { maw: (c, e) => overMaw(c, e), crux: (c, e) => overBloat(c, e), butcher: (c, e) => overButcher(c, e), watcher: (c, e) => overWatcher(c, e), keepsake: (c, e) => overKeepsake(c, e) },
};
/** the Gravity Drive's dressing, drawn after drawDrive(b); b null = its aftermath */
export function xmasDrive(b) { driveDress(b); }
