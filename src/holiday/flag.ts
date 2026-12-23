// HOLIDAY GRODIUS (branch `holiday`): one flag for the whole mode. holiday/index.html sets window.__GRODIUS_HOLIDAY in a
// classic inline script, which runs before any module, so every module reads the final value at load. The regular
// page (index.html) never sets it, and Node (unit tests, probes) has no window: HOLIDAY is false there and every
// holiday branch is dead code, so the regular game, its harness and layout parity are untouched.
// A leaf: no imports, so registry.ts, save.ts and the other leaves can read it.
export const HOLIDAY: boolean = typeof globalThis !== 'undefined' && !!(globalThis as any).__GRODIUS_HOLIDAY;
/** a localStorage key for this mode: the holiday page keeps its own profile, run save and LAB, so a friend's holiday
 *  run never touches a regular Grodius save on the same phone */
export const hkey = (k: string): string => (HOLIDAY ? k.replace(/^grodius\./, 'grodius.holiday.') : k);
