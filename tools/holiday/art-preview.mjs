// Holiday Grodius art preview: draws a registered boss's art module on a plain dark canvas in a set of poses, no sim,
// no hit flash, scaled up 3x for review. Usage: node tools/holiday/art-preview.mjs <url> <out.png> <kind> <poses JSON>
import { chromium } from 'playwright';
const [url, out, kind, poses] = process.argv.slice(2);
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url + 'holiday/');
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
const r = await p.evaluate(async ({ kind, poses }) => {
  const A = (await import(`/src/render/gross/boss/${kind}.ts`)).default;
  const core = await import('/src/core.ts');
  const P = JSON.parse(poses), cw = 240, ch = 200;
  const cv = document.createElement('canvas'); cv.width = cw * P.length; cv.height = ch;
  const c = cv.getContext('2d'); c.fillStyle = '#1a2230'; c.fillRect(0, 0, cv.width, ch);
  P.forEach((o, i) => { c.save(); c.translate(i * cw + cw * .55, ch * .55); A.draw(c, { t: 100, t2: 100, wt: 0, st: 'idle', ph: 0, ...o }); c.restore(); });
  const big = document.createElement('canvas'); big.width = cv.width * 3; big.height = ch * 3; const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, big.width, big.height);
  return big.toDataURL();
}, { kind, poses });
const fs = await import('node:fs'); fs.writeFileSync(out, Buffer.from(r.split(',')[1], 'base64'));
console.log(JSON.stringify(errs)); await b.close();
