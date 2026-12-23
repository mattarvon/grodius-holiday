// Holiday Grodius Krampus rig: flies the first Orbit stage on a phone-sized touch viewport, kills the ship once (the
// game's own killPlayer), and screenshots the 150 f take, the respawn with the coal on, and the coal shot off.
// Usage: node tools/holiday/krampus-shots.mjs <url> <outDir>
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url + 'holiday/?stage=orbit&x=600&kit=mid');
await p.waitForFunction(() => window.__started && window.__G().state === 'play', null, { timeout: 30000 });
await p.evaluate(async () => { const F = await import('/src/flow.ts'); window.__F = F; });
await p.touchscreen.tap(300, 200); // autofire from the first touch
await p.waitForTimeout(1500);
await p.evaluate(() => window.__F.killPlayer());
const at = [150, 500, 900, 1400, 1900, 2300];
let t0 = 0;
for (const [i, ms] of at.entries()) { await p.waitForTimeout(ms - t0); t0 = ms; await p.screenshot({ path: `${OUT}/k-${i}.png` }); console.log(i, JSON.stringify(await p.evaluate(() => { const g = window.__G(); return { alive: g.P.alive, deadT: g.G.deadT, coal: g.P.coal }; }))); }
for (let i = 0; i < 4; i++) { await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/c-${i}.png` }); console.log('c', i, JSON.stringify(await p.evaluate(() => { const g = window.__G(); return { alive: g.P.alive, coal: g.P.coal, banner: g.G.banner && g.G.banner.text }; }))); }
console.log('errs', JSON.stringify(errs)); await b.close();
