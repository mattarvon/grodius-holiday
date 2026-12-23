// Holiday Grodius stage-boss rig: opens /holiday/ with any jump query (e.g. stage=orbit&x=boss&kit=full, or
// layout=short&stage=ice&x=boss&kit=full) in a landscape phone touch viewport (844x390 @2x), keeps the ship alive and
// firing, logs the mini / Drive state and screenshots every `every` ms. Output: <outDir>/<tag>-NN.png.
// HOLD=0.3 holds the boss at 30% HP (its late look) so a long run sees every pose.
// Usage: node tools/holiday/xboss-shots.mjs <url> <outDir> <tag> <query> [shots=10] [every=2500] [dpr=2]
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, OUT, tag, q, n = '10', every = '2500', dpr = '2'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: +dpr, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${url}holiday/?${q}`);
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
const HOLD = +(process.env.HOLD || 0); // HOLD=f: keep the boss above f of its HP (a rig-only poke, to see every phase's look)
const god = setInterval(() => p.evaluate((h) => { const g = window.__G(); if (g.P) g.P.inv = 30; const m = g.G && g.G.mini, B = g.G && g.G.boss; if (h) { if (m && !m.dead && m.hp < m.max * h) m.hp = m.max * h; if (B && !B.dying && B.hp < B.max * h) B.hp = B.max * h; } }, HOLD).catch(() => {}), 200);
if (!process.env.NOFIRE) await p.touchscreen.tap(200, 200); // touch autofire from the first touch (NOFIRE=1: look-only)
for (let i = 0; i < +n; i++) {
  await p.waitForTimeout(+every);
  const st = await p.evaluate(() => {
    const g = window.__G(), m = g.G && g.G.mini, B = g.G && g.G.boss;
    return { state: g.state, mini: m && { k: m.k, st: m.st, hp: Math.round(m.hp), max: Math.round(m.max), x: Math.round(m.x), y: Math.round(m.y), jaw: m.jaw && +m.jaw.toFixed(2), wounded: m.wounded }, boss: B && { hp: Math.round(B.hp), max: Math.round(B.max), x: Math.round(B.x), y: Math.round(B.y), dying: B.dying, st: B.st || B.ph } };
  });
  console.log(i, JSON.stringify(st));
  await p.screenshot({ path: `${OUT}/${tag}-${String(i).padStart(2, '0')}.png` });
}
clearInterval(god);
console.log('errs', JSON.stringify(errs.slice(0, 10)));
await b.close();
