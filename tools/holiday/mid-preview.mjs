// Holiday Grodius midboss art preview: draws midboss kind's art on a dark canvas in a set of poses, the regular art on
// the top row and the holiday art (render/xmas/hooks.ts xmasFn / xmasOver) under it, no sim, scaled 3x for review.
// The choir's two nailbars are drawn at their orbit too. Usage:
// node tools/holiday/mid-preview.mjs <url> <out.png> <kind> <poses JSON> [bg]
import { chromium } from 'playwright';
const [url, out, kind, poses, bg = '#1a2230'] = process.argv.slice(2);
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url + 'holiday/');
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
const r = await p.evaluate(async ({ kind, poses, bg }) => {
  const { MID_ART } = await import('/src/render/gross/mid/index.ts');
  const H = await import('/src/render/xmas/hooks.ts');
  const EN = await import('/src/render/enemies.ts');
  const B = await import('/src/render/gross/baked.ts');
  const ST = (await import('/src/state.ts')).$;
  B.bakedWarm(kind);
  for (let i = 0; i < 100 && !B.bakedReady(kind); i++) await new Promise((r) => setTimeout(r, 50));
  const A = MID_ART[kind], P = JSON.parse(poses), cw = 150, ch = 150;
  const cv = document.createElement('canvas'); cv.width = cw * P.length; cv.height = ch * 2;
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
  if (bg === 'grid') { c.fillStyle = '#1a2230'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < P.length; i++) for (let r = 0; r < 2; r++) for (let g = -70; g <= 70; g += 10) { c.fillRect(i * cw + cw * .55 + g, r * ch, .5, ch); c.fillRect(i * cw, r * ch + ch * .5 + g, cw, .5); } }
  const ents = P.map((o) => ({ k: kind, x: 0, y: 0, t: 100, wt: 0, st: 'idle', hp: 80, max: 80, r: 13, ha: Math.PI, ...o }));
  for (let row = 0; row < 2; row++) P.forEach((o, i) => {
    const e = ents[i], dr = row ? (H.xmasFn(kind) || A.draw) : A.draw;
    e.x = i * cw + cw * .55; e.y = row * ch + ch * .5;
    c.save(); c.translate(e.x, e.y);
    if (o.flash) c.filter = 'brightness(2.6) saturate(.4)';
    dr(c, e); if (row) H.xmasOver(c, e);
    c.restore();
    if (kind === 'choir' && !o.dead) for (let j = 0; j < 2; j++) {
      const a = (o.spin || 0) + j * Math.PI, bar = { k: 'nailbar', par: e, i: j, hp: o.barHp ?? 20, max: 20, sing: o.sing || 0, t: 100, dead: false };
      const bx = e.x + Math.cos(a) * 31, by = e.y + Math.sin(a) * 31;
      c.save(); c.translate(bx, by); (row ? EN.drawFor(bar) : EN.DRAW.nailbar)(c, bar); if (row) H.xmasOver(c, bar); c.restore();
    }
  });
  const big = document.createElement('canvas'); big.width = cv.width * 3; big.height = cv.height * 3; const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, big.width, big.height);
  return big.toDataURL();
}, { kind, poses, bg });
const fs = await import('node:fs'); fs.writeFileSync(out, Buffer.from(r.split(',')[1], 'base64'));
console.log(JSON.stringify(errs)); await b.close();
