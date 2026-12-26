// SAINT NICK probe (HOLIDAY GRODIUS): how long a run takes to reach him, and how his fight goes at the end of Open Orbit.
//   time   a run from START, stepped in the sim with an unkillable ship: the seconds to his WARNING and to his entrance
//   fight  each kit against him where the game holds him, two ships: AIM (unkillable, level with his face, the shortest the
//          fight can be) and HUMAN (tools/pilot.mjs's human profile: ~320 ms to react, a noisy hand; it dodges, so it is off
//          target for part of the fight). A hit that would kill is counted and the ship put back, so every fight has an end;
//          "clean" is the share of fights won with no such hit. Also the most threats up at once per phase (SN.stack)
//   run    the whole first stage by the human pilot, from START, taking pods and random perks: what it carries when it meets
//          him, and that fight. A death strips the guns as the game does and the ship goes on in place (no rewind)
//   real   the same with nothing put back: the game's own ships, checkpoints and game over. beat: SAINT NICK went down
// Usage: node tools/with-vite.mjs --port 5211 -- node tools/holiday/santa-probe.mjs {URL}holiday/ [time|fight|run|real|all] [seeds=8]
import { chromium } from 'playwright';
import { hostGuard } from '../host-guard.mjs';
import { PILOT } from '../pilot.mjs';
const [url, MODE = 'all', N = '8'] = process.argv.slice(2);
const KITS = {
  bare: {}, //                                                             nothing picked up at all
  starter: { speed: 1, missile: 1, wardLv: 1 }, //                          a first run that caught a few pods
  stage1: { speed: 2, missile: 1, double: 1, options: 1, wardLv: 1 }, //    tools/boss-probe.mjs's STAGE 1 kit
};
const b = await chromium.launch(), errs = [];
/** one frame of the human pilot against m (SAINT NICK or null), aiming to sit at (x0, ty). Page side */
const HUMAN = `window.__human = (m, ty, SN, W, x0) => {
    // what pilot.mjs cannot read by itself. A ship standing in a marked ring or lane gets its way out as the goal, once
    // the tell is READ frames old (the human profile's 19 + 6); a ship outside one sees it as a body and keeps out
    const fk = [], READ = 25, P = window.__G().P; let tx = x0, gy = ty;
    const ring = (x, y, r, t) => { if (t < READ) return; const d = Math.hypot(P.x - x, P.y - y) || 1; if (d > r + 6) fk.push({ k: 'ring', x, y, r, t }); else { const ux = (P.x - x) / d, uy = (P.y - y) / d; tx = x + ux * (r + 30); gy = y + (uy || 1) * (r + 30); } };
    const lane = (y, hw, t, x, v) => { if (t < READ) return; fk.push({ k: 'lane', x, y, vx: -v, vy: 0, r: hw, t }); if (Math.abs(gy - y) < hw + 14) { const s = P.y < y ? -1 : 1, o = y + s * (hw + 14); gy = o > 12 && o < 212 ? o : y - s * (hw + 14); } };
    if (m) {
      for (const q of m.bl) if (q.t >= 0 && q.t < SN.blastT + SN.blastF) ring(q.x, q.y, q.r, q.t);
      for (const q of W.enemies) if (q.k === 'xdeer' && q.fuse - q.t < SN.blastT) ring(q.x - SN.deerV * (q.fuse - q.t), q.ly, SN.deerR, SN.blastT - q.fuse + q.t);
      if (m.st === 'deer' || m.st === 'tree') lane(m.ly, 11, m.wt, 480, 0);
      if (m.ru.t) lane(m.ru.y, SN.ruHw, m.ru.t, m.ru.x + SN.ruV * Math.max(0, SN.ruTell - m.ru.t), SN.ruV);
      if (m.st === 'run') lane(m.ly, SN.chargeHw, m.wt, m.x + SN.chargeV * (SN.chargeT - m.wt), SN.chargeV);
      if (m.st === 'charge' && m.cx === 0) lane(m.ly, SN.chargeHw, 99, m.x, SN.chargeV);
    }
    const g = window.__G(); window.__pilotStep({ ...g, enemies: g.enemies.concat(fk) }, tx, gy);
};`;
const open = async (seed) => {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(hostGuard);
  await p.addInitScript(PILOT); await p.addInitScript(HUMAN);
  await p.addInitScript((s0) => { let s = s0 | 0, now = 0;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    performance.now = () => now; window.requestAnimationFrame = () => 1; window.setTimeout = () => 0; window.speechSynthesis = undefined; window.AudioContext = window.webkitAudioContext = undefined;
    try { localStorage.clear(); } catch (e) {} window.__pilotHuman = { seed: s0 }; }, seed * 7919);
  await p.goto(url); await p.waitForFunction(() => window.__started, null, { timeout: 30000 });
  await p.evaluate(() => window.__pilotLoad());
  return p;
};
if (MODE === 'time' || MODE === 'all') for (let s = 1; s <= Math.min(3, +N); s++) {
  const p = await open(s);
  console.log(`time, seed ${s}:`, JSON.stringify(await p.evaluate(async () => {
    const { $ } = await import('/src/state.ts'), ST = await import('/src/step.ts'), F = await import('/src/flow.ts'), IN = await import('/src/input.ts');
    $.gate = false; F.newGame(0); $.state = 'play'; IN.K.KeyZ = true;
    const o = {};
    for (let f = 1; f < 60 * 400; f++) {
      $.P.inv = 30; $.P.alive = true; $.G.pick = null; $.G.pickQ = 0; $.P.y = 127 + Math.sin(f / 70) * 80;
      ST.step();
      if (!o.warn && $.G.banner && /NICK/.test($.G.banner.sub || '')) { o.warn = +(f / 60).toFixed(1); o.warnScroll = Math.round($.G.scroll); }
      if ($.G.mini && $.G.mini.k === 'santa') { o.santa = +(f / 60).toFixed(1); break; }
    }
    return o;
  })));
  await p.close();
}
if (MODE === 'run' || MODE === 'all') for (let s = 1; s <= +N; s++) {
  const p = await open(s);
  console.log(`run, seed ${s}:`, JSON.stringify(await p.evaluate(async () => {
    const { $ } = await import('/src/state.ts'), W = await import('/src/world.ts'), ST = await import('/src/step.ts'), F = await import('/src/flow.ts'), IN = await import('/src/input.ts'), PK = await import('/src/perks.ts');
    const { SN } = await import('/src/enemies/boss/_xmas.ts');
    $.gate = false; F.newGame(0); $.state = 'play'; IN.K.KeyZ = true;
    const o = { deaths: 0, bossDeaths: 0 }; let t0 = -1;
    for (let f = 1; f < 60 * 600; f++) {
      const G = $.G, P = $.P, m = G.mini && G.mini.k === 'santa' ? G.mini : null;
      if (G.pick) { const q = G.pick.opts[Math.floor(Math.random() * G.pick.opts.length)]; PK.take(q.id || q); }
      if (m && !o.kit) { o.kit = Object.fromEntries(['speed', 'missile', 'double', 'laser', 'pyre', 'options', 'wardLv'].map((k) => [k, P[k] || 0]).filter(([, v]) => v)); o.pow = +(G.pow || 0).toFixed(2); o.lvl = G.lvl; o.at = +(f / 60).toFixed(0); }
      if (m && t0 < 0 && m.x < 460) t0 = f;
      if (t0 > 0 && (!m || m.st === 'dying')) { o.fight = +((f - t0) / 60).toFixed(1); break; }
      if (!P.alive) { t0 > 0 ? o.bossDeaths++ : o.deaths++; P.alive = true; P.inv = 120; G.deadT = 0; G.deadP = null; G.lives = 9; G.pend = G.pend.filter((q) => !q.feed); }
      let c = null, bd = 170; for (const q of W.caps) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (q.x > 12 && d < bd) { bd = d; c = q; } }
      let t = null; bd = 1e9; for (const q of W.enemies) if (!q.dead && q.x > P.x + 20 && q.x < 470 && q.x - P.x < bd) { bd = q.x - P.x; t = q; }
      window.__human(m, c ? c.y : m ? m.y + m.wy : t ? t.y : 110, SN, W, c ? c.x : 90);
      ST.step();
    }
    return o;
  })));
  await p.close();
}
if (MODE === 'real' || MODE === 'all') for (let s = 1; s <= +N; s++) {
  const p = await open(s);
  console.log(`real, seed ${s}:`, JSON.stringify(await p.evaluate(async () => {
    const { $ } = await import('/src/state.ts'), W = await import('/src/world.ts'), ST = await import('/src/step.ts'), F = await import('/src/flow.ts'), IN = await import('/src/input.ts'), PK = await import('/src/perks.ts');
    const { SN } = await import('/src/enemies/boss/_xmas.ts');
    $.gate = false; F.newGame(0); $.state = 'play'; IN.K.KeyZ = true;
    const o = { deaths: 0, bossDeaths: 0 }; let t0 = -1, up = true;
    for (let f = 1; f < 60 * 600; f++) {
      const G = $.G, P = $.P, m = G.mini && G.mini.k === 'santa' ? G.mini : null;
      if (G.pick) { const q = G.pick.opts[Math.floor(Math.random() * G.pick.opts.length)]; PK.take(q.id || q); }
      if (m && !o.kit) { o.kit = Object.fromEntries(['speed', 'missile', 'double', 'laser', 'pyre', 'options', 'wardLv'].map((k) => [k, P[k] || 0]).filter(([, v]) => v)); o.pow = +(G.pow || 0).toFixed(2); o.lvl = G.lvl; o.at = +(f / 60).toFixed(0); }
      if (m && t0 < 0 && m.x < 460) t0 = f;
      if (m && m.st === 'dying') { o.beat = true; o.at2 = +(f / 60).toFixed(0); o.ships = G.lives; break; }
      if ($.state !== 'play') { o.over = $.state; break; } // out of ships
      if (!P.alive) { if (up) { m || t0 > 0 ? o.bossDeaths++ : o.deaths++; } up = false; ST.step(); continue; } // the game's own death: a ship lost, then its checkpoint
      up = true;
      let c = null, bd = 170; for (const q of W.caps) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (q.x > 12 && d < bd) { bd = d; c = q; } }
      let t = null; bd = 1e9; for (const q of W.enemies) if (!q.dead && q.x > P.x + 20 && q.x < 470 && q.x - P.x < bd) { bd = q.x - P.x; t = q; }
      window.__human(m, c ? c.y : m ? m.y + m.wy : t ? t.y : 110, SN, W, c ? c.x : 90);
      ST.step();
    }
    return o;
  })));
  await p.close();
}
if (MODE === 'fight' || MODE === 'all') {
  const rows = {};
  for (let s = 1; s <= +N; s++) {
    const p = await open(s);
    const r = await p.evaluate(async (KITS) => {
      const { $ } = await import('/src/state.ts'), W = await import('/src/world.ts'), ST = await import('/src/step.ts'), F = await import('/src/flow.ts'), IN = await import('/src/input.ts');
      const LY = await import('/src/layout.ts'), { SN } = await import('/src/enemies/boss/_xmas.ts'), SK = await import('/src/enemies/boss/_santakit.ts');
      const out = {}, pop = (v) => { let n = 0; for (; v; v &= v - 1) n++; return n; };
      for (const [name, kit] of Object.entries(KITS)) for (const who of ['aim', 'human']) {
        $.gate = false; F.newGame(0); $.state = 'play'; IN.K.KeyZ = true;
        const r = LY.rowOfKind('orbit'); $.G.scroll = r.warnX - 20; $.G.si = $.G.script.findIndex((e) => e.x >= r.warnX - 20);
        for (const a of [W.enemies, W.eshots, W.caps, W.shots]) a.length = 0;
        const fit = () => Object.assign($.P, { speed: 0, missile: 0, double: 0, laser: 0, pyre: 0, options: 0, wardLv: 0, ...kit });
        fit(); $.P.shield = $.P.wardLv ? 2 : 0;
        let t0 = -1, tSplit = null, hits = 0, first = null, f = 0, end = null, ward = 0; const stack = [0, 0], by = {}, seen = {};
        for (; f < 60 * 200; f++) {
          const m = $.G.mini && $.G.mini.k === 'santa' ? $.G.mini : null;
          if (m && t0 < 0 && m.x < 460) t0 = f;
          if (t0 >= 0 && (!m || m.st === 'dying')) { end = f; break; }
          $.G.pick = null; $.G.pickQ = 0;
          if (m) { const n = pop(SK.threats(m)); stack[m.ph] = Math.max(stack[m.ph], n); if (m.ph && tSplit == null) tSplit = f; seen[m.st] = 1; if (m.ru.t) seen.ru = 1; }
          const ty = m ? m.y + (m.wy || 0) : 127;
          if (who === 'aim') { $.P.inv = 30; $.P.alive = true; $.P.x = 90; $.P.y += Math.max(-2.5, Math.min(2.5, Math.max(12, Math.min(240, ty)) - $.P.y)); }
          else {
            window.__human(m, ty, SN, W, 90);
          }
          const sh = $.P.shield;
          ST.step();
          if ($.P.shield <= sh - 1) ward++;
          if (!$.P.alive) { // the hit that would have cost a life: count it, name the nearest threat, put the ship back as it was
            hits++; if (first == null) first = +((f - t0) / 60).toFixed(1);
            const P = $.P; let bd = 40, bk = 'other';
            for (const q of W.eshots) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; bk = 'shot:' + Object.keys(SK.TH).find((k) => SK.TH[k] === q.th); } }
            for (const q of W.enemies) { const d = Math.hypot(q.x - P.x, q.y - P.y) - q.r; if (d < bd) { bd = d; bk = q.k; } }
            if (m) { for (const q of m.bl) if (q.t >= SN.blastT && q.t <= SN.blastT + SN.blastF + 1 && Math.hypot(q.x - P.x, q.y - P.y) < q.r + 3) bk = 'blast:' + q.k; if (m.ru.t && Math.abs(m.ru.x - P.x) < 40 && Math.abs(m.ru.y - P.y) < 20) bk = 'ru'; }
            by[bk] = (by[bk] || 0) + 1; (window.__hl ||= []).push([bk, m && m.st, m && m.wt, m && m.cx, m && [m.x | 0, m.y | 0, m.ly | 0], [P.x | 0, P.y | 0], m && m.ru.t, m && SK.threats(m)].join(' '));
            P.alive = true; P.inv = 120; $.G.deadT = 0; $.G.deadP = null; $.G.lives = 9; $.G.hitstop = 0; $.G.pend = $.G.pend.filter((q) => !q.feed); fit();
          }
        }
        out[name + ' ' + who] = { s: end == null ? null : +((end - t0) / 60).toFixed(1), split: tSplit && +((tSplit - t0) / 60).toFixed(1), hits, ward, first, stack, by, seen: Object.keys(seen).length };
      }
      return out;
    }, KITS);
    if (process.env.HITS) console.log(await p.evaluate(() => (window.__hl || []).join('\n')));
    await p.close();
    for (const [k, v] of Object.entries(r)) (rows[k] ||= []).push(v);
  }
  const med = (a) => { const q = a.filter((v) => v != null).sort((x, y) => x - y); return q.length ? q[q.length >> 1] : null; };
  for (const [k, v] of Object.entries(rows)) {
    const by = {}; for (const q of v) for (const [n, c] of Object.entries(q.by)) by[n] = (by[n] || 0) + c;
    const t = v.map((q) => q.s);
    console.log(`${k.padEnd(14)} fight s: median ${med(t)} (${Math.min(...t.map((x) => x ?? 999))}-${Math.max(...t.map((x) => x ?? 999))})  split at ${med(v.map((q) => q.split))}  killing hits/fight ${(v.reduce((a, q) => a + q.hits, 0) / v.length).toFixed(1)}  ward hits ${(v.reduce((a, q) => a + q.ward, 0) / v.length).toFixed(1)}  clean ${v.filter((q) => !q.hits).length}/${v.length}  first at ${med(v.map((q) => q.first))}  max threats ${Math.max(...v.map((q) => q.stack[0]))}/${Math.max(...v.map((q) => q.stack[1]))}  ${JSON.stringify(by)}`);
  }
}
console.log('page errors', errs.length, errs[0] || '');
await b.close();
