// Holiday Grodius boss-dressing preview: flies a jump query on /holiday/ (no firing, ship invulnerable) until an enemy of
// `kind` is up, then draws copies of it in each pose on a dark canvas: row 1 its own art, row 2 with the holiday
// dressing (render/xmas/hooks.ts xmasFn / xmasOver), scaled 3x for review. Output: one PNG.
// Usage: node tools/holiday/xboss-preview.mjs <url> <out.png> <kind> <query> <posesJSON> [cell=120]
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, kind, q, poses, cell = '120'] = process.argv.slice(2);
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${url}holiday/?${q}`);
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
const god = setInterval(() => p.evaluate(() => { const g = window.__G(); if (g.P) g.P.inv = 30; }).catch(() => {}), 200);
// SPAWN=/src/enemies/watcher.ts:watcher calls that export once (for a kind no jump reaches on cue)
if (process.env.SPAWN) { await p.waitForTimeout(1500); await p.evaluate(async (sp) => { const [m, f] = sp.split(':'); (await import(m))[f](); }, process.env.SPAWN); }
await p.waitForFunction((k) => window.__G().enemies.some((e) => e.k === k && !e.dead), kind, { timeout: 90000 });
await p.waitForTimeout(1500);
const r = await p.evaluate(async ({ kind, poses, cell }) => {
  const EN = await import('/src/render/enemies.ts'), H = await import('/src/render/xmas/hooks.ts');
  const e0 = window.__G().enemies.find((e) => e.k === kind && !e.dead);
  const P = JSON.parse(poses), cw = +cell, ch = +cell;
  const cv = document.createElement('canvas'); cv.width = cw * P.length; cv.height = ch * 2;
  const c = cv.getContext('2d'); c.fillStyle = '#121822'; c.fillRect(0, 0, cv.width, cv.height);
  P.forEach((o, i) => {
    for (let row = 0; row < 2; row++) {
      const E = { ...e0, flash: 0, ...o };
      c.save(); c.translate(i * cw + cw * .5, row * ch + ch * .5);
      if (row) { (H.xmasFn(kind) || EN.DRAW[kind])(c, E); H.xmasOver(c, E); } else EN.DRAW[kind](c, E);
      c.restore();
    }
  });
  const big = document.createElement('canvas'); big.width = cv.width * 3; big.height = cv.height * 3; const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, big.width, big.height);
  return big.toDataURL();
}, { kind, poses, cell });
clearInterval(god);
fs.writeFileSync(out, Buffer.from(r.split(',')[1], 'base64'));
console.log(JSON.stringify(errs)); await b.close();
