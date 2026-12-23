// Holiday Grodius reskin rig: jumps into the first biome stage on /holiday/ in a phone-sized touch viewport, spawns a
// mutant (the yeti), a few hatchlings (reindeer calves) and a pod (present) in front of the ship, and screenshots.
// Usage: node tools/holiday/reskin-shots.mjs <url> <outDir>
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${url}holiday/?stage=biome&slot=0&x=600&kit=mid`);
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
await p.waitForTimeout(1500);
await p.evaluate(async () => {
  const g = window.__G(); g.P.inv = 9999;
  const S = await import('/src/enemies/spawn.ts'), U = await import('/src/enemies/update.ts'), W = await import('/src/world.ts');
  const fy = W.floorAt(g.G.scroll + 330);
  const m = S.mk('mutant', 330, fy - 18, { fy, st: 'walk', wt: 0, cool: 40, spd: .3 }); if (m) m.hp = 9999; window.__m = m;
  for (let i = 0; i < 3; i++) { const h = S.mk('hatch', 400 + i * 30, 90 + i * 25, { kid: 1 }); if (h) h.hp = 999; }
  U.dropCap(200, 120); U.dropCap(230, 150);
});
console.log(await p.evaluate(() => { const m = window.__m; return m ? JSON.stringify({x: m.x, y: m.y, k: m.k, dead: m.dead}) : 'nom'; }));
for (let i = 0; i < 4; i++) { await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/r${i}.png` }); }
console.log('errs', JSON.stringify(errs.slice(0, 10)));
await b.close();
