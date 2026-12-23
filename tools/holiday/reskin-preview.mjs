// Holiday Grodius reskin preview: draws the yeti (mutant), reindeer calf (hatch) and present (pod) art from
// src/render/xmas/reskin.ts on a dark canvas in a few poses, no sim, scaled 4x for review.
// Usage: node tools/holiday/reskin-preview.mjs <url> <out.png>
import { chromium } from 'playwright';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url + 'holiday/');
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
const r = await p.evaluate(async () => {
  const X = await import('/src/render/xmas/reskin.ts');
  const cw = 70, ch = 80, cols = 8;
  const cv = document.createElement('canvas'); cv.width = cw * cols; cv.height = ch * 2;
  const c = cv.getContext('2d'); c.fillStyle = '#1a2230'; c.fillRect(0, 0, cv.width, cv.height);
  const Y = [{ t: 0 }, { t: 13 }, { t: 26 }, { st: 'tel', wt: 22, t: 5 }, { st: 'tel', wt: 42, t: 5 }, { st: 'hurl', wt: 20, t: 5 }, { st: 'hurl', wt: 2, t: 5 }, { dead: 1, t: 5 }];
  Y.forEach((o, i) => { c.save(); c.translate(i * cw + cw * .55, ch * .68); X.drawYeti(c, { x: 0, y: 0, ...o }); c.restore(); });
  for (let i = 0; i < 4; i++) { c.save(); c.translate(i * cw + cw * .5, ch * 1.45); X.drawCalf(c, { t: i * 8, ph: 0, fromLeft: i === 3 }); c.restore(); }
  const H = ['#ff5a3a', '#3aa0ff', '#ffd23a', '#7cff5a'];
  H.forEach((h, i) => X.drawPresent(c, (4 + i) * cw + cw * .5, ch * 1.45, h, i * 10));
  const big = document.createElement('canvas'); big.width = cv.width * 4; big.height = cv.height * 4; const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, big.width, big.height);
  return big.toDataURL();
});
const fs = await import('node:fs'); fs.writeFileSync(out, Buffer.from(r.split(',')[1], 'base64'));
console.log(JSON.stringify(errs)); await b.close();
