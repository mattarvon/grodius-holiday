// SAINT NICK at the end of Open Orbit, in a real browser (HOLIDAY GRODIUS): jumps to just before his WARNING on a landscape
// phone viewport, lets the game run in real time with an unkillable ship, and keeps one screenshot of the WARNING, the
// entrance, each attack's tell and its release, Rudolph's lane and pass, the split, the kill, the stage card and the fork.
// Then a real run (no jump) in the stepped sim: the checkpoint before him, a death in his fight (it must come back to that
// checkpoint and to him), an app restart resumed from the save, and the boss each biome slot builds after him.
// Usage: node tools/with-vite.mjs --port 5212 -- node tools/holiday/santa-shots.mjs {URL} <outDir>
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { try { if (!localStorage.getItem('grodius.holiday.v1')) localStorage.setItem('grodius.holiday.v1', JSON.stringify({ meta: { v: 2 }, asked: true })); } catch (e) {}
  // every buffer the game starts, by its clip name (as probe.mjs does)
  window.__play = []; const o = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w = 0, ...r) { if (this.buffer?.clip) window.__play.push(this.buffer.clip); return o.call(this, w, ...r); }; });
await p.goto(`${url}holiday/?stage=orbit&x=boss&kit=mid&seed=7`);
await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
await p.touchscreen.tap(200, 200);
const got = {}, track = new Set(), clips = new Set();
let sLast = 0, held = false;
const look = () => p.evaluate(async (hold) => {
  const g = window.__G(), G = g.G, m = G && G.mini, MU = await import('/src/music.ts');
  if (g.P) { g.P.inv = 30; const tr = g.enemies.find((e) => e.k === 'xtree' && !e.dead); // off a tree's lane, so some live to burst by themselves
    g.P.y = tr ? (tr.ly > 120 ? 45 : 190) : 110 + Math.sin(performance.now() / 900) * 55; g.P.x = 80; }
  if (G && G.pick) { G.pick = null; G.pickQ = 0; }
  if (hold && m && m.k === 'santa' && m.hp > 0) m.hp = Math.max(m.hp, m.max * (m.ph ? .3 : .56));
  return { state: g.state, banner: G && G.banner && G.banner.text, sub: G && G.banner && G.banner.sub, tally: !!(G && G.tally), fork: !!(G && G.fork), ft: G && G.fork ? G.fork.t : 0, scroll: G && G.scroll, ss: G && G.scrollSpeed, track: MU.musicNow().want, clips: window.__play.splice(0),
    m: m && { k: m.k, st: m.st, wt: m.wt, t: m.t, ph: m.ph, tr: m.tr, hp: m.hp, x: m.x, ru: m.ru ? m.ru.t : 0, rx: m.ru ? m.ru.x : 0, title: m.title, bl: m.bl ? m.bl.filter((q) => q.t >= 0).map((q) => [q.k, q.t]) : [] },
    kids: g.enemies.filter((e) => e.own).map((e) => [e.k, e.t, e.pt || 0, e.x | 0]) };
}, held);
const WANT = { // name -> when; the first match keeps a shot
  '01-warning': (s) => /NICK/.test(s.sub || '') && !s.m,
  '02-entrance': (s) => s.m && s.m.t > 25 && s.m.t < 70,
  '03-sack-tell': (s) => s.m && s.m.st === 'gift' && s.m.wt > 15,
  '04-reindeer-lane': (s) => s.m && s.m.st === 'deer' && s.m.wt > 20 && s.m.wt < 45,
  '05-reindeer-gallop': (s) => s.kids.some((e) => e[0] === 'xdeer' && e[1] > 15 && e[1] < 45),
  '06-reindeer-ring': (s) => s.m && (s.m.bl.some((q) => q[0] === 'deer' && q[1] > 12 && q[1] < 40)),
  '07-reindeer-blast': (s) => s.m && s.m.bl.some((q) => q[0] === 'deer' && q[1] >= 46 && q[1] < 56),
  '08-coal': (s) => s.m && s.m.st === 'coal' && s.m.wt > 20,
  '09-tree-lane': (s) => s.m && s.m.st === 'tree' && s.m.wt > 20,
  '10-tree': (s) => s.kids.some((e) => e[0] === 'xtree' && e[1] > 25),
  '11-tree-shaking': (s) => s.kids.some((e) => e[0] === 'xtree' && e[2] > 8),
  '12-laugh': (s) => s.m && s.m.st === 'laugh' && s.m.wt > 48,
  '13-rudolph-lane': (s) => s.m && s.m.ru > 25 && s.m.ru < 62,
  '14-rudolph-pass': (s) => s.m && s.m.ru > 76 && s.m.rx < 380 && s.m.rx > 60,
  '15-split': (s) => s.m && s.m.tr > 20 && s.m.tr < 80,
  '16-ornaments': (s) => s.m && s.m.bl.some((q) => q[0] === 'orn' && q[1] < 40),
  '17-two-trees': (s) => s.kids.filter((e) => e[0] === 'xtree' && e[1] > 15).length > 1,
  '18-run-lane': (s) => s.m && s.m.st === 'run' && s.m.wt > 45,
  '19-dying': (s) => s.m && s.m.st === 'dying' && s.m.wt > 60,
  '20-kill': (s) => s.banner === 'OFF THE LIST',
  '21-stage-card': (s) => s.tally && !s.m && got['20-kill'],
  '22-fork': (s) => s.fork && s.ft > 60,
};
const P1 = ['03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14'], P2 = ['16', '17', '18'];
const has = (l) => l.every((k) => Object.keys(got).some((n) => n.startsWith(k)));
const t0 = Date.now(); let ph = 0;
held = true; // hold him above each phase's cut until its attacks have all been seen, then let the guns finish it
while (Date.now() - t0 < 420000 && !got['22-fork']) {
  const s = await look();
  s.clips.forEach((c) => clips.add(c)); if (s.track) track.add(s.track);
  for (const [n, f] of Object.entries(WANT)) if (!got[n] && f(s)) { await p.screenshot({ path: `${OUT}/${n}.png` }); got[n] = JSON.stringify({ ...s, clips: undefined }); break; }
  if (s.m && s.m.k === 'santa') held = s.m.ph ? !has(P2) : !has(P1);
  await p.waitForTimeout(30);
}
for (const n of Object.keys(WANT)) console.log(got[n] ? 'ok   ' : 'MISS ', n, (got[n] || '').slice(0, 260));
console.log('music:', [...track].join(', '), '| clips:', [...clips].filter((c) => /xmas|matty|siren/.test(c)).join(', '));
console.log('page errors', errs.length, errs[0] || '');
await p.close();

// ---- the run around him, stepped
const boot = async () => {
  const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push(e.message));
  await q.addInitScript(() => { window.requestAnimationFrame = () => 1; });
  await q.goto(`${url}holiday/`); await q.waitForFunction(() => window.__started, null, { timeout: 30000 }); return q;
};
const q = await boot();
console.log('run:', JSON.stringify(await q.evaluate(async () => {
  const { $ } = await import('/src/state.ts'), ST = await import('/src/step.ts'), F = await import('/src/flow.ts'), LY = await import('/src/layout.ts');
  $.gate = false; F.newGame(0); $.state = 'play';
  const go = (until, max = 60 * 200, inv = true) => { let f = 0; for (; f < max && !until(); f++) { if (inv) { $.P.inv = 30; } $.G.pick = null; $.G.pickQ = 0; ST.step(); } return f; };
  const nick = () => $.G.mini && $.G.mini.k === 'santa' && $.G.mini.t > 200;
  go(nick); const o = { layout: LY.layout().id, first: Math.round($.G.scroll), cp: $.G.cpX, lives: $.G.lives };
  $.P.inv = 0; $.P.shield = 0; $.G.gasp = 1; F.killPlayer(); o.died = !$.P.alive;
  go(() => $.P.alive, 400, false); o.back = Math.round($.G.scroll); o.livesAfter = $.G.lives; o.miniGone = !$.G.mini;
  o.again = go(nick) < 60 * 200; o.againAt = Math.round($.G.scroll);
  return o;
})));
await q.close();
const r = await boot();
console.log('resume:', JSON.stringify(await r.evaluate(async () => {
  const { $ } = await import('/src/state.ts'), ST = await import('/src/step.ts'), F = await import('/src/flow.ts'), RS = await import('/src/runsave.ts');
  const o = { keys: Object.keys(localStorage) }; $.gate = false;
  o.ok = F.resumeLast();
  o.state = $.state; o.scroll = $.G && Math.round($.G.scroll);
  const go = (until, max = 60 * 200) => { let f = 0; for (; f < max && !until(); f++) { $.P.inv = 30; $.P.alive = true; $.G.pick = null; $.G.pickQ = 0; $.G.resumeT = 0; ST.step(); } return f < max; };
  if ($.state === 'play' || $.state === 'pause') { $.state = 'play'; o.nick = go(() => $.G.mini && $.G.mini.k === 'santa' && $.G.mini.t > 200); }
  if (o.nick) { $.G.mini.hp = 0; $.G.mini.ph = 1; o.fork = go(() => $.G.fork && $.G.fork.t > 50); o.stageAtFork = $.G.stage; o.opts = $.G.fork && $.G.fork.opts;
    if (o.fork) { o.t = 0; const g = $.G.fork; for (let i = 0; i < 900 && $.G.stage === 0; i++) { $.P.inv = 30; $.G.pick = null; if ($.G.fork) { $.P.x = 480 * .74; $.P.y = $.G.fork.gy[0]; } ST.step(); }
      o.stage = $.G.stage; o.route = $.G.route; o.slot0 = $.G.script.map((e) => e.k).filter((k) => /^boss/.test(k)); } }
  return o;
})));
console.log('page errors', errs.length, errs[0] || '');
await b.close();
