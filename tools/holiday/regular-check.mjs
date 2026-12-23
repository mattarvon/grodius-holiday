// Holiday Grodius check: the REGULAR page (no /holiday/) in a phone viewport, jumped into Open Orbit, to confirm none of the
// holiday dressing leaks into the regular game. Usage: node tools/holiday/regular-check.mjs <url> <out.png>
import { chromium } from 'playwright';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url + '?stage=orbit&x=600&kit=mid');
await p.waitForFunction(() => window.__started && window.__G().state === 'play', null, { timeout: 30000 });
await p.waitForTimeout(2500);
await p.screenshot({ path: out });
console.log('holiday flag', await p.evaluate(() => !!globalThis.__GRODIUS_HOLIDAY), 'errs', JSON.stringify(errs));
await b.close();
