// HOLIDAY GRODIUS difficulty tweaks from play feedback, read only by the holiday page (src/holiday/flag.ts gates every
// use). The regular game never applies them: the harness and the regular difficulty spec are untouched.
/** SQUID SAUCER 2000 (enemies/mid/ufo.ts), Open Orbit's midboss: Matty's friends found it "a little bit too hard"
 *  (2026-12-23). A moderate nerf; every telegraph, tell length and attack shape is unchanged */
export const XUFO = {
  /** its HP: three quarters, so the fight ends about a quarter sooner */
  hp: .75,
  /** its cooldown between attacks: 30% longer, so fewer lashes, swells and litters land per fight */
  cad: 1.3,
  /** reindeer calves (hatchlings) per litter: one fewer, never under 2 */
  kids: 1,
};
