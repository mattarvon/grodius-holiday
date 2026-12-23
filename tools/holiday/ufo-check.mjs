// Holiday Grodius check: spawns SQUID SAUCER 2000 in Open Orbit on the holiday page and the regular page, and prints its
// HP and the cooldowns between its attacks, so the holiday-only nerf (src/holiday/tune.ts XUFO) can be compared.
// Usage: node tools/holiday/ufo-check.mjs <url>
import { chromium } from 'playwright';
const [url] = process.argv.slice(2);
const b = await chromium.launch();
for (const page of ['holiday/', '']) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${url}${page}?stage=orbit&x=600&kit=mid`);
  await p.waitForFunction(() => window.__started && window.__G().state === 'play', null, { timeout: 30000 });
  const r = await p.evaluate(async () => {
    const U = await import('/src/enemies/mid/ufo.ts'); U.spawnUfo(); const e = window.__G().G.mini; e.leave = 99999;
    const g = window.__G(); g.P.inv = 99999; const cools = [];
    let last = e.cool;
    await new Promise((res) => { const t0 = performance.now(); const iv = setInterval(() => { if (e.cool !== last) { cools.push(e.cool); last = e.cool; } if (performance.now() - t0 > 14000) { clearInterval(iv); res(); } }, 50); });
    return { hp: Math.round(e.max), cools };
  });
  console.log(page || '(regular)', JSON.stringify(r), 'errs', JSON.stringify(errs));
}
await b.close();
