import { describe, expect, it } from 'vitest';
import { decodeDuel, encodeDuel, Run, simulate, tune } from '../src';
import { catalog } from '../src/catalog';

/** Заїзд людини: кожна передача трохи невчасно. */
function drive(slug: string, stage: 0 | 1 | 2) {
  const run = new Run(tune(catalog.find((c) => c.slug === slug)!, stage));
  while (!run.finished) {
    if (run.state.shiftLeft <= 0 && run.state.rpm >= run.shiftPoints[run.state.gear] * 0.93 && run.state.tick % 7 === 0) run.shiftUp();
    run.step(false);
  }
  return run.result();
}

describe('дуель', () => {
  const slug = 'bmw-3-series-f30-340i';
  const run = drive(slug, 1);
  const code = encodeDuel({ slug, stage: 1, reaction: 0.234, shiftTicks: run.shiftTicks }, run.quarterMile);

  it('запис, код і повтор дають той самий час', () => {
    for (const car of catalog) {
      const r = drive(car.slug, 2);
      const back = decodeDuel(encodeDuel({ slug: car.slug, stage: 2, reaction: 0.2, shiftTicks: r.shiftTicks }, r.quarterMile), catalog);
      expect(back?.result, car.slug).toEqual(r);
    }
    expect(decodeDuel(code, catalog)?.total).toBeCloseTo(run.quarterMile + 0.234, 10);
  });
  it('старт на обертах: ідеальний швидший, провал і буксування повільніші, код їх зберігає', () => {
    for (const car of catalog) {
      const [normal, bog, perfect, spin] = ([0, 1, 2, 3] as const).map((launch) => simulate(car, { launch }));
      expect(perfect.quarterMile, car.slug).toBeLessThan(normal.quarterMile);
      expect(Math.min(bog.quarterMile, spin.quarterMile), car.slug).toBeGreaterThan(normal.quarterMile);
      expect(normal.quarterMile - perfect.quarterMile, car.slug).toBeLessThan(0.15);
      const back = decodeDuel(encodeDuel({ slug: car.slug, stage: 0, reaction: 0.2, shiftTicks: perfect.shiftTicks, launch: 2 }, perfect.quarterMile), catalog);
      expect(back?.launch, car.slug).toBe(2);
    }
  });
  it('код не потребує екранування в адресі', () => {
    expect(encodeURIComponent(code)).toBe(code);
    expect(code.length).toBeLessThan(120);
  });
  it('зіпсовані й підправлені коди відкидає', () => {
    const p = code.split('~');
    const swap = (i: number, v: string) => p.map((x, k) => (k === i ? v : x)).join('~');
    for (const bad of ['', 'undefined', '~~~~~', swap(0, '9'), swap(1, 'lada'), swap(2, '7'), swap(3, '-5'), swap(3, '99999'), swap(4, 'zz.1'), swap(4, '1.2.3.4.5.6.7.8.9'), swap(5, '9000'), `${code}~2`, `${code}~7`, 'x'.repeat(5000)]) {
      expect(decodeDuel(bad, catalog), bad.slice(0, 60)).toBeNull();
    }
  });
});
