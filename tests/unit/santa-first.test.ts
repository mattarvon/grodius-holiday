// SAINT NICK as HOLIDAY GRODIUS's first boss: where he is placed with the holiday flag on and off, and the rules of his new
// attacks (enemies/boss/_santakit.ts) driven through the real enemies/update.ts hurt() / updEnemy(), the shared modules
// stubbed (the keepsake-sim.test.ts pattern).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const noop = () => {};
const W = vi.hoisted(() => ({ enemies: [] as any[], eshots: [] as any[], caps: [] as any[], orbs: [] as any[], geysers: [] as any[] }));
const S = vi.hoisted(() => ({ hits: 0, cleared: 0, banners: [] as string[] }));
vi.mock('../../src/core', () => ({
  C: { blood: '', bloodD: '', bloodL: '' }, DC: ['', '', '', '', '', ''], FIRE: [], H: 270, TS: 4, PH: 254, W: 480, TAU: Math.PI * 2, R: () => .5, rr: (a: number) => a, ri: (a: number) => a, pick: (a: any[]) => a[0],
  clamp: (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), lerp: (a: number, b: number, t: number) => a + (b - a) * t,
  dist2: (a: number, b: number, c: number, d: number) => (a - c) ** 2 + (b - d) ** 2, sstep: (v: number) => v,
}));
vi.mock('../../src/sprites', () => ({ SPR: {} }));
vi.mock('../../src/platform', () => ({ NATIVE: false, TOUCH: false, buzz: noop }));
vi.mock('../../src/textures', () => ({ mkTex: () => ({}) }));
vi.mock('../../src/render/util', () => ({ glow: noop, light: noop }));
vi.mock('../../src/render/biomeart', () => ({ drawFX: noop, biomePat: noop, biomeTerrainFill: noop, biomeEdge: noop, drawBiomeBG: noop, drawBiomeDecor: noop, splatCols: noop, biomeDark: noop, biomeMist: noop }));
vi.mock('../../src/boss/update', () => ({ startBoss: noop }));
vi.mock('../../src/enemies/mid/ufo', () => ({ ufoWarn: noop }));
vi.mock('../../src/save', () => ({ SET: { flashes: true }, lv: () => 0 }));
vi.mock('../../src/audio', () => ({ AU: {}, BANK: {}, nz: noop, tone: noop, sample: () => false, thr: () => true, bankWant: noop, quipAfterKill: () => null, sfx: new Proxy({}, { get: () => () => {} }) }));
vi.mock('../../src/music', () => ({ duckMusic: noop }));
vi.mock('../../src/world', () => ({ ...W, CEIL: new Float32Array(4), FLOOR: new Float32Array(4), shots: [], ceilAt: () => 0, floorAt: () => 224 }));
vi.mock('../../src/fx/spawn', () => ({ drop: noop, flash: noop, gib: noop, gore: noop, mist: noop, pop: noop, spark: noop, splat: noop }));
vi.mock('../../src/perks', () => ({ gainXP: noop, pk: () => 0, spillSlick: noop }));
vi.mock('../../src/stages', () => ({ startStage: noop, clearStage: () => { S.cleared++; }, deepPay: () => 1 }));
vi.mock('../../src/mutations', () => ({ countKill: noop }));
vi.mock('../../src/player', () => ({ WARD_MAX: 3, playerHit: () => { S.hits++; }, slotMaxed: () => false }));
vi.mock('../../src/contraptions', () => ({ onKillContraptions: noop }));
vi.mock('../../src/enemies/elite', () => ({ eliteKill: noop, eliteTick: noop }));
vi.mock('../../src/enemies/spawn', async () => {
  const { MID_ET } = await import('../../src/enemies/mid/roster');
  const eshoot = (x: number, y: number, a: number, sp: number, k: string) => { const s = { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, k, r: 4, t: 0 }; W.eshots.push(s); return s; };
  return {
    BS: () => 1, aimA: () => Math.PI, wrapA: (a: number) => a, fan: noop, every: () => false, onScreen: () => true, eshoot,
    ring: (x: number, y: number, n: number, a0: number, sp: number, k: string) => { for (let i = 0; i < n; i++) eshoot(x, y, a0 + i, sp, k); },
    behindWave: noop, butcher: noop, corpse: noop, crawler: noop, crossT: noop, eyeT: noop, flayer: noop, formation: noop, hatch: noop, dolls: noop, hookE: noop,
    logLine: noop, maw: noop, midboss: noop, miniWarn: noop, womb: noop, crux: noop, mutant: noop, slime: noop, sentry: noop, watcher: noop,
    volley: () => true, endVolley: noop,
    banner: (t: string) => { S.banners.push(t); },
    mk: (k: string, x: number, y: number, o: any = {}) => {
      const e: any = { k, x, y, vx: 0, vy: 0, t: 0, flash: 0, rot: 0, dead: false, ...MID_ET[k], ...o };
      e.max = e.hp; W.enemies.push(e);
      return e;
    },
  };
});

/** the modules as the holiday page (on) or the regular page (off) loads them: HOLIDAY is read once, at load */
async function load(on: boolean) {
  vi.resetModules();
  (globalThis as any).__GRODIUS_HOLIDAY = on;
  return {
    flag: (await import('../../src/holiday/flag')).HOLIDAY,
    reg: await import('../../src/enemies/boss/registry'),
    layout: await import('../../src/layout'),
    up: await import('../../src/enemies/update'),
    rng: await import('../../src/rng'),
    scripts: await import('../../src/enemies/scripts'),
    kit: await import('../../src/enemies/boss/_santakit'),
    SN: (await import('../../src/enemies/boss/_xmas')).SN as any,
    $: (await import('../../src/state')).$ as any,
  };
}
afterEach(() => { delete (globalThis as any).__GRODIUS_HOLIDAY; });

const ends = (m: any, id: string) => {
  m.layout.setLayout(id);
  m.$.G = { loop: 0, stage: 0, rank: 0, scroll: 0, seed: 1, st: {} };
  return m.scripts.stageScript(0, m.rng.stream(m.rng.seedOf(1, 0, 0))).map((s: any) => String(s.k));
};

describe('SAINT NICK placement', () => {
  it('ends Open Orbit on the holiday page, and the Maw is not there', async () => {
    const m = await load(true);
    expect(m.flag).toBe(true);
    expect(m.reg.orbitBoss(true)).toBe('santa');
    const s = ends(m, 'long4');
    expect(s.at(-1)).toBe('boss:santa');
    expect(s).not.toContain('maw');
  });
  it('flies Rudolph then THE KEEPSAKE in Descents 1 and 3, the home boss then Rudolph in Descents 2 and 4', async () => {
    const { reg } = await load(true);
    for (const loop of [0, 1, 2, 3]) {
      const odd = loop % 2 === 0;
      expect(reg.bossFor(0, loop, true)).toBe(odd ? 'rudolph' : null);
      expect(reg.bossFor(1, loop, true)).toBe(odd ? 'keepsake' : 'rudolph');
    }
  });
  it('leaves the regular page alone: the Maw ends Open Orbit, the slots are as they were', async () => {
    const m = await load(false);
    expect(m.flag).toBe(false);
    expect(m.reg.orbitBoss(true)).toBe(null);
    const s = ends(m, 'long4');
    expect(s).toContain('maw');
    expect(s).not.toContain('boss:santa');
    expect(m.reg.bossFor(0, 0, true)).toBe(null);
    expect(m.reg.bossFor(1, 0, true)).toBe('keepsake');
  });
  it('never reaches the short layout (not a picker), flag or no flag', async () => {
    const { reg } = await load(true);
    expect(reg.orbitBoss(false)).toBe(null);
  });
});

describe('SAINT NICK attacks', () => {
  let m: any, e: any;
  beforeEach(async () => {
    m = await load(true);
    m.layout.setLayout('long4');
    W.enemies.length = 0; W.eshots.length = 0; S.hits = 0; S.cleared = 0; S.banners.length = 0;
    m.$.G = { t: 0, loop: 0, stage: 0, rank: 0, score: 0, bio: 0, combo: 0, comboT: 0, kills: 0, maxCombo: 0, scroll: 0, shake: 0, hitstop: 0, white: 0, st: { kills: 0, chain: 0 }, pend: [] };
    m.$.P = { x: 90, y: 100, alive: true };
    m.$.meta = { bio: 0, lv: {} };
    m.reg.BOSS_SIM.santa.spawn('');
    e = m.$.G.mini; e.x = e.tx; e.t = m.SN.enter;
  });
  /** n frames of everything in the fight, as updEnemies does */
  const step = (n = 1) => { for (let i = 0; i < n; i++) for (const q of [...W.enemies]) if (!q.dead) m.up.updEnemy(q); };
  const kids = (k: string) => W.enemies.filter((q) => q.k === k && !q.dead);
  const blasts = () => e.bl.filter((q: any) => q.t >= 0);

  it('telegraphs every attack for 44 frames or more', () => {
    const { SN } = m;
    for (const k of ['giftT', 'laughT', 'coalT', 'spewT', 'chargeT', 'deerT', 'treeT', 'ornT', 'blastT', 'ruTell']) expect(SN[k], k).toBeGreaterThanOrEqual(44);
  });
  it('a reindeer shot down shows its ring for the whole tell before it can hurt', () => {
    e.st = 'idle'; e.cool = 1e9;
    m.kit.looseDeer(e, 0);
    const d = kids('xdeer')[0];
    m.$.P.x = d.x; m.$.P.y = d.y + 25; // inside the blast, outside the body
    m.up.hurt(d, 99, d.x, d.y, 1);
    expect(d.dead).toBe(true);
    expect(blasts()).toHaveLength(1);
    step(m.SN.blastT);
    expect(S.hits).toBe(0);
    step(1);
    expect(S.hits).toBeGreaterThan(0);
  });
  it('its blast ends: a ship that enters the ring after the lethal frames is safe', () => {
    e.cool = 1e9; m.$.P.y = 20;
    m.kit.blast(e, 200, 200, 'deer', true);
    step(m.SN.blastF);
    m.$.P.x = 200; m.$.P.y = 200;
    step(m.SN.blastEnd);
    expect(S.hits).toBe(0);
  });
  it('a reindeer flown into goes off at once, and one left alone goes off when its fuse ends', () => {
    e.cool = 1e9;
    m.kit.looseDeer(e, 0);
    const d = kids('xdeer')[0]; m.$.P.x = d.x; m.$.P.y = d.y;
    step(2);
    expect(d.dead).toBe(true); expect(S.hits).toBeGreaterThan(0);
    m.$.P.x = 90; m.$.P.y = 20; S.hits = 0;
    m.kit.looseDeer(e, 0);
    const f = kids('xdeer')[0]; f.ly = 180;
    step(m.SN.deerFuse - 1); expect(f.dead).toBe(false);
    step(1); expect(f.dead).toBe(true);
    expect(S.hits).toBe(0);
  });
  it('a tree shot down bursts into fewer needles than one left to burst', () => {
    e.cool = 1e9;
    m.kit.launchTree(e, 60);
    let t = kids('xtree')[0]; m.up.hurt(t, 99, t.x, t.y, 1);
    expect(W.eshots).toHaveLength(m.SN.treeN[0]);
    W.eshots.length = 0;
    m.kit.launchTree(e, 60); t = kids('xtree')[0]; t.x = m.SN.treeX;
    step(m.SN.blastT + 1);
    expect(t.dead).toBe(true);
    expect(W.eshots).toHaveLength(m.SN.treeN[1]);
  });
  it('allows two kinds of threat before the split, three after, and holds the next until one is gone', () => {
    e.st = 'idle';
    m.kit.looseDeer(e, 0);
    expect(m.kit.mayStart(e, 'coal')).toBe(true);
    m.kit.launchTree(e, 60);
    expect(m.kit.mayStart(e, 'coal')).toBe(false);
    e.ph = 1;
    expect(m.kit.mayStart(e, 'coal')).toBe(true);
    e.ph = 0; kids('xtree')[0].x = 20; // past the ship
    expect(m.kit.mayStart(e, 'coal')).toBe(true);
  });
  it('never lays two ship-height lanes over each other: the reindeer, the run and Rudolph', () => {
    e.st = 'idle'; e.ph = 1;
    m.kit.looseDeer(e, 0);
    expect(m.kit.mayStart(e, 'run')).toBe(false);
    expect(m.kit.mayStart(e, 'ru')).toBe(false);
    W.enemies.pop(); e.ru.t = 5;
    expect(m.kit.mayStart(e, 'deer')).toBe(false);
    expect(m.kit.mayStart(e, 'tree')).toBe(true);
  });
  it('lights Rudolph\'s lane for the whole tell before he can hurt, and the lane never moves', () => {
    e.cool = 1e9; e.ruT = 1; m.$.P.x = 440;
    step(1); expect(e.ru.t).toBe(1);
    const y = e.ru.y;
    step(m.SN.ruTell - 2); expect(S.hits).toBe(0);
    m.$.P.y = 200; step(40);
    expect(e.ru.y).toBe(y); expect(S.hits).toBe(0);
  });
  it('keeps to two threats through a whole first phase, wherever the ship flies up and down', () => {
    let most = 0;
    for (let i = 0; i < 3000; i++) {
      m.$.P.y = 40 + (i * 3) % 160;
      step(1);
      for (let j = W.eshots.length - 1; j >= 0; j--) { const s = W.eshots[j]; s.x += s.vx; s.y += s.vy; s.t++; if (s.x < -10 || s.y > 300 || s.y < -40 || s.x > 520) W.eshots.splice(j, 1); }
      let b = m.kit.threats(e), n = 0; for (; b; b &= b - 1) n++;
      most = Math.max(most, n);
    }
    expect(e.ph).toBe(0);
    expect(most).toBe(m.SN.stack[0]);
  });
  it('plays the split, then the dying beat, then the kill clears the stage and everything he let loose', () => {
    e.cool = 1e9;
    const face = () => m.up.hurt(e, 1e4, e.x + m.SN.head[0] * m.SN.z, e.y + m.SN.head[1] * m.SN.z, 1);
    face();
    expect(e.hp).toBeCloseTo(e.max * m.SN.split); // no damage carries past the cut
    step(1); expect(e.ph).toBe(1);
    step(100); e.cool = 1e9; e.rate = 0;
    m.kit.looseDeer(e, 0); m.kit.launchTree(e, 60);
    e.hp0 = e.hp; face();
    expect(e.dead).toBe(false);
    step(2);
    expect(e.st).toBe('dying');
    expect(kids('xdeer').length + kids('xtree').length).toBe(0);
    step(m.SN.dieF);
    expect(e.dead).toBe(true); expect(S.cleared).toBe(1);
  });
});
