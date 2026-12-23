// @ts-nocheck
// HOLIDAY GRODIUS midbosses: rep = replacement draws by kind, over = dressing over the kind's own art (render/xmas/hooks.ts).
//   choir    -> THE ABOMINABLE (./mid/snowman.ts): a replacement; its nailbars become frozen crewmen
//   cyst, prentice, brood, ufo -> dressed over their own art (./mid/dress.ts), so every baked tell stays as it is
import drawSnowman, { drawCrewBar } from './mid/snowman';
import { DRESS } from './mid/dress';
import { DRAW } from '../enemies';
import { BOSS_X } from './bosses';
/** the nailbar's holiday draw: the choir's are frozen crewmen; anyone else's bars go on to the boss dressing or their own art */
function nailbar(c, e) {
  if (e.par && e.par.k === 'choir') return drawCrewBar(c, e);
  (BOSS_X.rep.nailbar || DRAW.nailbar)(c, e);
}
export const MID_X = { rep: { choir: drawSnowman, nailbar }, over: DRESS };
