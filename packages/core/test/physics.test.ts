import { describe, expect, it } from 'vitest';
import { powerKwAt, simulate } from '../src';
import { catalog } from '../src/catalog';
import { records } from '../src/records';

const results = catalog.map((car) => ({ car, run: simulate(car, { until200: true }) }));
const errors = results.map(({ car, run }) => run.zeroTo100! - car.factory.zeroTo100);

describe('точність моделі на всьому каталозі', () => {
  it('RMS 0-100 не гірший за 0.235 с', () => {
    expect(Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)).toBeLessThanOrEqual(0.235);
  });
  it('щонайменше 83% авто в межах 0.3 с', () => {
    expect(errors.filter((e) => Math.abs(e) <= 0.3).length / errors.length).toBeGreaterThanOrEqual(0.83);
  });
  it('жодне авто не відхиляється більш ніж на 0.85 с', () => {
    expect(results.filter((_, i) => Math.abs(errors[i]) > 0.85).map(({ car }) => car.slug)).toEqual([]);
  });
  it('відомі 0-200 у межах 3%', () => {
    for (const { car, run } of results) {
      if (car.factory.zeroTo200) expect(Math.abs(run.zeroTo200! / car.factory.zeroTo200 - 1), car.slug).toBeLessThanOrEqual(0.03);
    }
  });
});

describe('каталог', () => {
  it('slug унікальні', () => {
    expect(new Set(catalog.map((c) => c.slug)).size).toBe(catalog.length);
  });
  it('криві зростають за обертами й дають заявлені піки', () => {
    for (const { engine } of catalog) {
      const { curve, redline, powerKw, torqueNm, code } = engine;
      for (let i = 1; i < curve.length; i++) expect(curve[i][0], code).toBeGreaterThan(curve[i - 1][0]);
      let peak = 0;
      for (let rpm = curve[0][0]; rpm <= redline; rpm += 50) peak = Math.max(peak, powerKwAt(curve, rpm));
      expect(Math.abs(peak / powerKw - 1), code).toBeLessThanOrEqual(0.04);
      expect(Math.max(...curve.map(([, nm]) => nm)), code).toBe(torqueNm);
    }
  });
});

describe('заїзд', () => {
  it('відтворюється за списком перемикань', () => {
    for (const { car } of results) {
      const run = simulate(car);
      expect(simulate(car, { shiftTicks: run.shiftTicks }), car.slug).toEqual(run);
    }
  });
  it('без перемикань авто впирається у відсічку і програє', () => {
    const car = catalog.find((c) => c.slug === 'bmw-3-series-f30-340i')!;
    expect(simulate(car, { shiftTicks: [] }).quarterMile).toBeGreaterThan(simulate(car).quarterMile + 2);
  });
});

it('рекорди: коректний час, джерело, без дублів, тюнінг швидший за сток', () => {
  const groups = new Map<string, string[]>();
  for (const r of records) {
    expect(r.timeS, r.car).toBeGreaterThan(1);
    expect(r.sourceUrl, r.car).toMatch(/^https:/);
    const key = `${r.metric} ${r.class}`;
    groups.set(key, [...(groups.get(key) ?? []), r.car]);
  }
  expect(groups.size).toBe(8);
  for (const [key, cars] of groups) {
    expect(new Set(cars).size, key).toBe(cars.length);
  }
  for (const metric of ['0-100', '100-200', '0-200', '402']) {
    const best = (cls: string) => Math.min(...records.filter((r) => r.metric === metric && r.class === cls).map((r) => r.timeS));
    expect(best('tuned'), metric).toBeLessThan(best('stock'));
  }
});
