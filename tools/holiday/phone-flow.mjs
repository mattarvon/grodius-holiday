// Holiday Grodius phone playtest: opens /holiday/ as a landscape phone (touch only, no keyboard), taps through the
// title into a run, drags the ship around by touch and logs state, ship position, shots and the music track.
// Usage: node tools/holiday/phone-flow.mjs <url> <outDir>
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const [url, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url + 'holiday/');
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
const vp = p.viewportSize();
const st = () => p.evaluate(() => { const g = window.__G(); return { state: g.state, px: g.P && Math.round(g.P.x), py: g.P && Math.round(g.P.y), alive: g.P && g.P.alive, en: g.enemies.length, music: [...document.querySelectorAll('audio')].map(a => a.src.slice(0, 30)).join('|') }; });
await p.waitForTimeout(1500);
await p.screenshot({ path: `${OUT}/0-title.png` });
for (let i = 0; i < 12; i++) {
  const s = await st(); console.log('tap', i, JSON.stringify(s));
  if (s.state === 'play') break;
  await p.touchscreen.tap(vp.width * .3, vp.height * .42);
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}/1-tap${i}.png` });
}
// drag: touchstart, moves, touchend (CDP touch events)
const cdp = await ctx.newCDPSession(p);
const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const a = await st();
await tp('touchStart', 200, 200);
for (let i = 1; i <= 30; i++) { await tp('touchMove', 200 + i * 6, 200 - i * 3); await p.waitForTimeout(16); }
await p.waitForTimeout(300);
const bb = await st();
await p.screenshot({ path: `${OUT}/2-drag.png` });
await tp('touchEnd');
console.log('drag', JSON.stringify(a), '->', JSON.stringify(bb));
await p.waitForTimeout(4000);
console.log('later', JSON.stringify(await st()));
await p.screenshot({ path: `${OUT}/3-play.png` });
console.log('music', JSON.stringify(await p.evaluate(async () => (await import('/src/music.ts')).musicNow())));
console.log('errs', JSON.stringify(errs));
await b.close();
