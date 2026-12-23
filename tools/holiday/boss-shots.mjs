// Holiday Grodius boss rig: jumps to a stage boss (the dev server's jump switch, src/jump.ts) in a phone-sized touch
// viewport, keeps the ship alive (inv) and firing, and screenshots the fight every `every` ms.
// Usage: node tools/holiday/boss-shots.mjs <url> <outDir> <slot 0|1> [shots=10] [every=2500] [extra query]
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, OUT, slot = '0', n = '10', every = '2500', extra = ''] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' || /warn/i.test(m.type())) errs.push(m.type() + ': ' + m.text()); });
await p.goto(`${url}holiday/?stage=biome&slot=${slot}&x=boss&kit=full${extra}`);
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
const god = setInterval(() => p.evaluate(() => { const g = window.__G(); if (g.P) { g.P.inv = 30; } window.__fire = 1; }).catch(() => {}), 200);
await p.evaluate(async () => { const I = await import('/src/input.ts'); window.__I = I; });
// one tap: on a touch device the game autofires from the first touch (input.ts touch.used)
await p.touchscreen.tap(200, 200);
for (let i = 0; i < +n; i++) {
  await p.waitForTimeout(+every);
  const st = await p.evaluate(() => { const g = window.__G(), m = g.G && g.G.mini; return { state: g.state, mini: m && { k: m.k, st: m.st, ph: m.ph, hp: Math.round(m.hp), max: Math.round(m.max), x: Math.round(m.x), y: Math.round(m.y) }, es: window.__G().G ? 0 : 0 }; });
  console.log(i, JSON.stringify(st));
  await p.screenshot({ path: `${OUT}/s${slot}-${String(i).padStart(2, '0')}.png` });
}
clearInterval(god);
console.log('errs', JSON.stringify(errs.slice(0, 10)));
await b.close();
