import { describe, expect, it } from 'vitest';
import { simulate, tunable, tune } from '../src';
import { catalog } from '../src/catalog';

const bySlug = (slug: string) => catalog.find((c) => c.slug === slug)!;
const gain = (slug: string, stage: 1 | 2) => tune(bySlug(slug), stage).engine.powerKw / bySlug(slug).engine.powerKw - 1;

describe('тюнінг', () => {
  it('сток і електро лишаються тим самим авто', () => {
    for (const car of catalog) {
      expect(tune(car, 0)).toBe(car);
      if (!tunable(car)) expect(tune(car, 2)).toBe(car);
    }
  });
  it('кожен Stage додає сил і не сповільнює авто', () => {
    for (const car of catalog.filter(tunable)) {
      const [stock, one, two] = ([0, 1, 2] as const).map((s) => tune(car, s));
      expect(one.engine.powerKw, car.slug).toBeGreaterThan(stock.engine.powerKw);
      expect(two.engine.powerKw, car.slug).toBeGreaterThan(one.engine.powerKw);
      expect(one.engine.torqueNm, car.slug).toBeGreaterThanOrEqual(stock.engine.torqueNm);
      const times = [stock, one, two].map((c) => simulate(c).quarterMile);
      expect(times[1], car.slug).toBeLessThan(times[0]);
      expect(times[2], car.slug).toBeLessThan(times[1]);
    }
  });
  it('турбо додає багато, атмосферний мало', () => {
    expect(gain('bmw-3-series-f30-340i', 1)).toBeGreaterThan(0.14);
    expect(gain('bmw-3-series-f30-340i', 2)).toBeLessThan(0.4);
    expect(gain('bmw-m3-e46-m3', 2)).toBeLessThan(0.1);
  });
  it('B58A тримає заміряні тюнерами цифри (98 RON)', () => {
    const ps = (kw: number) => Math.round(kw * 1.35962);
    for (const slug of ['bmw-7-series-g11-740i', 'bmw-7-series-g11-740li-xdrive', 'bmw-3-series-f30-340i']) {
      const [one, two] = ([1, 2] as const).map((s) => tune(bySlug(slug), s).engine);
      expect([ps(one.powerKw), one.torqueNm], slug).toEqual([425, 600]);
      expect([ps(two.powerKw), two.torqueNm], slug).toEqual([445, 620]);
    }
  });
  it('заїзд на тюнінгу відтворюється за списком перемикань', () => {
    for (const car of catalog.filter(tunable)) {
      const tuned = tune(car, 2);
      const run = simulate(tuned);
      expect(simulate(tuned, { shiftTicks: run.shiftTicks }), car.slug).toEqual(run);
    }
  });
});
