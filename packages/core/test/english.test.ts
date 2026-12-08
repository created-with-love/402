import { describe, expect, it } from 'vitest';
import { catalog } from '../src/catalog';
import { englishCar, englishRecord } from '../src/english';
import { records } from '../src/records';

const CYRILLIC = /[а-яіїєґ]/i;

describe('англійські дані', () => {
  it('у назвах авто немає кирилиці, а slug той самий', () => {
    for (const car of catalog) {
      const en = englishCar(car);
      expect(`${en.make} ${en.model} ${en.generation} ${en.name} ${en.engine.name} ${en.gearbox.name}`).not.toMatch(CYRILLIC);
      expect(en.slug).toBe(car.slug);
    }
  });
  it('у рекордах немає кирилиці, і назви не злилися', () => {
    const en = records.map(englishRecord);
    for (const r of en) expect(`${r.car} ${r.spec} ${r.note} ${r.sourceName}`).not.toMatch(CYRILLIC);
    expect(new Set(en.map((r) => r.car)).size).toBe(new Set(records.map((r) => r.car)).size);
  });
});
