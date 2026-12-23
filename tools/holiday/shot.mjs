// Holiday Grodius screenshot rig: boots a page in a phone-sized touch viewport (landscape, the way friends will hold
// it) and grabs frames. Usage: node tools/holiday/shot.mjs <url> <out.png> [waitMs] [taps]
import { chromium } from 'playwright';
const [url, out, wait = '2500'] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(url);
await p.waitForTimeout(+wait);
await p.screenshot({ path: out });
console.log(JSON.stringify({ title: await p.title(), errs }));
await b.close();
