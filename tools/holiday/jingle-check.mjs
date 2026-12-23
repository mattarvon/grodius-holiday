// HOLIDAY GRODIUS music check (src/holiday/jingle.ts): renders every procedural track in Chromium and reports, per
// track, when it finished (render time = since the previous track), the main thread's long tasks meanwhile, its length, peak, RMS and the loop seam (RMS of the last vs first 50 ms, and the sample
// step across the seam against the track's typical step). Saves each WAV so a human can listen.
// Usage: node tools/with-vite.mjs --port 5240 -- node tools/holiday/jingle-check.mjs {URL} [outDir]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const URL0 = process.argv[2] || 'http://127.0.0.1:5240/';
const OUT = process.argv[3] || '/tmp/claude-1000/-home-matt-claude-remote/7cf5161d-1639-5e43-a3c8-0b0baef6d311/scratchpad/jingle';
const NAMES = ['xmas-title', 'xmas-stage', 'xmas-over', 'xmas-shop', 'xmas-boss'];
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
let fail = 0;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('pageerror:', e.message));
  await page.goto(URL0 + 'holiday/', { waitUntil: 'load' });
  const res = await page.evaluate(async (names) => {
    const m = await import('/src/holiday/jingle.ts');
    const long = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) long.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: false }); } catch (e) {}
    const t0 = performance.now(), done = {};
    m.xmasWarm(44100);
    m.xmasWarm(44100); // idempotent
    while (names.some((n) => !done[n]) && performance.now() - t0 < 60000) {
      for (const n of names) if (!done[n] && m.xmasUrl(n)) done[n] = performance.now() - t0;
      await new Promise((r) => setTimeout(r, 10));
    }
    const longR = long.slice(); // only while rendering (the parsing below is this check's own work)
    const out = [];
    let prev = 0;
    for (const n of names) {
      const url = m.xmasUrl(n);
      if (!url) { out.push({ n, missing: true }); continue; }
      const ab = await (await fetch(url)).arrayBuffer();
      const v = new DataView(ab), nc = v.getUint16(22, true), sr = v.getUint32(24, true), bytes = v.getUint32(40, true);
      const frames = bytes / (2 * nc), pcm = new Int16Array(ab, 44, frames * nc);
      let peak = 0, ss = 0, step = 0, seam = 0;
      const ch = (c, i) => pcm[i * nc + c] / 32768;
      for (let i = 0; i < frames; i++) for (let c = 0; c < nc; c++) {
        const x = ch(c, i); peak = Math.max(peak, Math.abs(x)); ss += x * x;
        if (i) step += Math.abs(x - ch(c, i - 1));
      }
      for (let c = 0; c < nc; c++) seam = Math.max(seam, Math.abs(ch(c, 0) - ch(c, frames - 1)));
      const w = Math.floor(0.05 * sr);
      const rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) for (let c = 0; c < nc; c++) s += ch(c, i) ** 2; return Math.sqrt(s / ((b - a) * nc)); };
      const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));
      const b64 = btoa(Array.from(new Uint8Array(ab), (x) => String.fromCharCode(x)).join(''));
      out.push({
        n, sr, nc, dur: frames / sr, doneMs: Math.round(done[n]), renderMs: Math.round(done[n] - prev),
        peakDb: db(peak), rmsDb: db(Math.sqrt(ss / (frames * nc))),
        headDb: db(rms(0, w)), tailDb: db(rms(frames - w, frames)),
        seamStep: seam, meanStep: step / ((frames - 1) * nc), b64,
      });
      prev = done[n];
    }
    return { out, long: longR };
  }, NAMES);
  console.log(`main-thread long tasks while rendering: ${res.long.length} (longest ${Math.max(0, ...res.long)} ms; ${res.long.join(', ')})`);
  for (const r of res.out) {
    if (r.missing) { console.log(`${r.n}: NOT RENDERED`); fail++; continue; }
    writeFileSync(join(OUT, r.n + '.wav'), Buffer.from(r.b64, 'base64'));
    const seamOk = r.seamStep < Math.max(0.02, r.meanStep * 6) && Math.abs(r.headDb - r.tailDb) < 6;
    const loudOk = r.peakDb <= -0.9 && r.rmsDb > -24 && r.rmsDb < -15;
    if (!seamOk || !loudOk) fail++;
    console.log(`${r.n.padEnd(11)} ${r.dur.toFixed(2)}s ${r.sr}Hz x${r.nc}  render ${r.renderMs} ms (ready at ${r.doneMs} ms)  ` +
      `peak ${r.peakDb.toFixed(2)} dBFS  RMS ${r.rmsDb.toFixed(2)} dBFS  seam: last50ms ${r.tailDb.toFixed(1)} / first50ms ${r.headDb.toFixed(1)} dB, ` +
      `step ${r.seamStep.toFixed(4)} (mean step ${r.meanStep.toFixed(4)})  ${seamOk && loudOk ? 'ok' : 'FAIL'}`);
  }
  console.log(`WAVs in ${OUT}`);
} finally { await browser.close(); }
process.exit(fail ? 1 : 0);
