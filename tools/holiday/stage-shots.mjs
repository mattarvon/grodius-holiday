// Holiday Grodius stage rig: jumps to each stage kind on /holiday/ (the dev server's jump switch, src/jump.ts) in a
// landscape phone touch viewport (844x390 @2x), keeps the ship alive and out of the way, and screenshots. With
// window.__xmasProf set it also reads the stage dressing's own per-frame cost (render/xmas/stage.ts) over ~2 s.
// With PERF=1, `world` is the perf meter's average world-draw ms (?perf, src/perf.ts; its readout shows in the shots):
// run with page '' for the regular game to compare.
// Usage: node tools/holiday/stage-shots.mjs <url> <outDir> [only,names] [page=holiday/]
// Output: <outDir>/stage-<name>.png and one JSON line per stage (scroll, biome strength, dressing ms/frame).
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, OUT, only = '', page = 'holiday/'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const STAGES = [
  ['orbit', 'stage=orbit&x=400&kit=mid'],
  ['orbit2', 'stage=orbit&x=1500&kit=mid'],
  ['derelict', 'stage=orbit&x=2300&kit=mid'],
  ['hull', 'stage=orbit&x=3800&kit=mid'],
  ['breach', 'stage=orbit&x=5300&kit=mid'],
  ['ice', 'stage=ice&x=1400&kit=mid'],
  ['ice2', 'stage=ice&x=2600&kit=mid'],
  ['acid', 'stage=acid&x=1400&kit=mid'],
  ['fire', 'stage=fire&x=1400&kit=mid'],
  ['snot', 'stage=snot&x=1400&kit=mid'],
  ['corridor', 'stage=drive&x=700&kit=full'],
  ['corridor2', 'stage=drive&x=1200&kit=full'],
  ['stroke', 'stage=drive&x=1700&kit=full'],
  ['chamber', 'stage=drive&x=boss&kit=full', 5500],
];
const want = only ? only.split(',') : null;
const b = await chromium.launch();
for (const [name, q, wait = 4200] of STAGES) {
  if (want && !want.includes(name)) continue;
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${url}${page}?${q}${process.env.PERF ? '&perf' : ''}`);
  await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
  const god = setInterval(() => p.evaluate(() => { const g = window.__G(); if (g.P) g.P.inv = 30; }).catch(() => {}), 200);
  await p.evaluate(() => { window.__xmasProf = { ms: 0, n: 0 }; });
  await p.waitForTimeout(wait);
  const st = await p.evaluate(async () => {
    const g = window.__G(), B = await import('/src/biomes.ts'), W = await import('/src/world.ts');
    const sc = g.G.scroll, bk = B.biomeK(sc + 240), A = W.AMT, pr = window.__xmasProf;
    return { state: g.state, sc: Math.round(sc), biome: bk[0], bk: +bk[1].toFixed(2), space: +A.space(sc).toFixed(2), hull: +A.hull(sc).toFixed(2), corr: +A.corr(sc).toFixed(2), core: +A.core(sc).toFixed(2), ms: pr.n ? +(pr.ms / pr.n).toFixed(3) : null, frames: pr.n, world: window.__perf ? +(window.__perf().world?.avg ?? 0).toFixed(2) : null };
  });
  await p.screenshot({ path: `${OUT}/stage-${name}.png` });
  clearInterval(god);
  console.log(name, JSON.stringify(st), errs.length ? 'ERRS ' + JSON.stringify(errs.slice(0, 3)) : '');
  await ctx.close();
}
await b.close();
