// HOLIDAY GRODIUS's late start (src/holiday/start.ts): where a fresh run begins, and what it is left with.
import { describe, expect, it } from 'vitest';
import { lateStart, startLate } from '../../src/holiday/start';
import { layout, setLayout } from '../../src/layout';

const LEAD = 120;
describe('the holiday late start', () => {
  it('begins just past the Saucer, before the crew knots, on the picker layout', () => {
    setLayout('long4');
    const r = layout().stages[0], x = lateStart(layout());
    expect(x).toBeGreaterThan(r.x0 + r.drift![0].gapEnd);
    expect(r.cps).toContain(x - r.x0); // one of the stage's own checkpoints: a place a run is already known to start from
    expect(x).toBeLessThan(r.sigs![0].a);
  });
  it('leaves the short layout at its start', () => {
    setLayout('short');
    expect(lateStart(layout())).toBe(0);
    setLayout('long4');
  });
  it('passes over the entries up to the start, keeps the rest, and fits the starter kit', () => {
    const G = { scroll: 0, si: 0, script: [{ x: 230 }, { x: 1080 }, { x: 2110 }, { x: 2111 }, { x: 4000 }] }, P: any = { speed: 0 };
    startLate(G, P, 2110, LEAD);
    expect(G.scroll).toBe(1990);
    expect(G.si).toBe(3);
    expect(P).toEqual({ speed: 1, missile: 1, wardLv: 1, shield: 2 });
  });
  it('does nothing with no late start', () => {
    const G = { scroll: 0, si: 0, script: [{ x: 230 }] }, P: any = {};
    startLate(G, P, 0, LEAD);
    expect(G).toEqual({ scroll: 0, si: 0, script: [{ x: 230 }] });
    expect(P).toEqual({});
  });
});
