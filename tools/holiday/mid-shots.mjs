// Holiday Grodius midboss rig: jumps into a biome stage on /holiday/ (or Open Orbit for the Saucer) in a landscape phone
// touch viewport, clears the field, spawns midboss <kind> through the game's own spawner, keeps the ship alive, fires on
// a tap (touch autofire) only after `hold` ms so the telegraphs play first, and screenshots every `every` ms.
// Logs the midboss state each shot. Usage:
// node tools/holiday/mid-shots.mjs <url> <outDir> <kind> [shots=14] [every=900] [hold=6000] [fireMul=1]
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, OUT, kind, n = '14', every = '900', hold = '6000', fireMul = '1'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const q = kind === 'ufo' ? 'stage=orbit&x=300&kit=full' : 'stage=biome&slot=0&x=600&kit=full';
await p.goto(`${url}holiday/?${q}`);
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
await p.waitForTimeout(1200);
await p.evaluate(async (kind) => {
  const g = window.__G(); g.P.inv = 99999; g.P.x = 60; g.P.y = 135;
  g.enemies.length = 0; g.G.mini = null;
  const S = await import('/src/enemies/spawn.ts'), R = await import('/src/enemies/mid/roster.ts');
  if (kind === 'ufo') (await import('/src/enemies/mid/ufo.ts')).spawnUfo(g.G.scroll + 2000, 4000);
  else S.midboss(kind, R.MID_NAMES[kind], undefined, 4000);
  window.__god = setInterval(() => { const q = window.__G(); if (q.P) { q.P.inv = 9999; } }, 100);
}, kind);
let fired = false;
const t0 = Date.now();
for (let i = 0; i < +n; i++) {
  await p.waitForTimeout(+every);
  if (!fired && Date.now() - t0 > +hold) { fired = true; await p.touchscreen.tap(150, 200); if (+fireMul > 1) await p.evaluate((m) => { const m0 = window.__G().G.mini; if (m0) { m0.hp /= m; } }, +fireMul); }
  const st = await p.evaluate(() => { const g = window.__G(), m = g.G.mini; return { title: m && m.title, st: m && m.st, wt: m && m.wt, lp: m && m.lp, hp: m && Math.round(m.hp), dead: m && !!m.dead, en: g.enemies.length }; });
  console.log(i, JSON.stringify(st));
  await p.screenshot({ path: `${OUT}/${kind}-${String(i).padStart(2, '0')}.png` });
}
console.log('errs', JSON.stringify(errs.slice(0, 10)));
await b.close();
