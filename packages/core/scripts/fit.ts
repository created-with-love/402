/**
 * Підбір спільних констант моделі. Навчається на 2/3 каталогу, перевіряється на решті.
 * Нічого не записує: знайдені значення переносяться в MODEL вручну.
 */
import { MODEL, Run, simulate } from '../src';
import { catalog } from '../src/catalog';
import type { CatalogCar } from '../src';

const to100 = (car: CatalogCar) => {
  const run = new Run(car);
  while (run.state.v < 100 / 3.6 && run.state.tick < 20000) run.step();
  return run.state.tick / 1000;
};
const error = (car: CatalogCar) => to100(car) - car.factory.zeroTo100;
const rms = (cars: CatalogCar[]) => Math.sqrt(cars.reduce((s, c) => s + error(c) ** 2, 0) / cars.length);

const train = catalog.filter((_, i) => i % 3 !== 0);
const test = catalog.filter((_, i) => i % 3 === 0);
const long = catalog.filter((c) => c.factory.zeroTo200);

// [об'єкт, ключ, мінімум, максимум]: фізично можливі межі
type Knob = [Record<string, number>, string, number, number];
const knobs: Knob[] = [
  [MODEL.grip, 'touring', 0.9, 1.1], [MODEL.grip, 'sport', 1, 1.2], [MODEL.grip, 'performance', 1.1, 1.35],
  [MODEL.gripUse, 'AWD', 0.82, 1], [MODEL.gripUse, 'FWD', 0.8, 1],
  [MODEL.efficiency, 'RWD', 0.82, 0.93], [MODEL.efficiency, 'FWD', 0.82, 0.93], [MODEL.efficiency, 'AWD', 0.78, 0.9],
  [MODEL.shiftTime, 'manual', 0.2, 0.5], [MODEL.shiftTime, 'automatic', 0.08, 0.3],
  [MODEL.launchRpm, 'manual', 0.45, 0.75], [MODEL.launchRpm, 'automatic', 0.3, 0.45], [MODEL.launchRpm, 'dct', 0.35, 0.6],
  [MODEL.engageTime, 'manual', 0.05, 0.4], [MODEL.engageTime, 'automatic', 0.05, 0.4], [MODEL.engageTime, 'dct', 0.05, 0.4], [MODEL.engageTime, 'single', 0.05, 0.5],
  [MODEL as never, 'converterGain', 0.1, 0.7], [MODEL as never, 'boostStart', 0.2, 0.8], [MODEL as never, 'boostTime', 0.3, 1.2],
  [MODEL as never, 'rotatingInertia', 0.0005, 0.0025],
];

const score = () =>
  rms(train) + 0.05 * Math.sqrt(long.reduce((s, c) => s + (simulate(c, { until200: true }).zeroTo200! - c.factory.zeroTo200!) ** 2, 0) / long.length);

console.log('before: train', rms(train).toFixed(3), 'test', rms(test).toFixed(3));
let best = score();
for (let step = 0.25; step > 0.015; step /= 2) {
  for (let round = 0; round < 3; round++) {
    for (const [obj, key, min, max] of knobs) {
      for (const dir of [1, -1]) {
        const old = obj[key];
        obj[key] = Math.min(max, Math.max(min, old + dir * step * (max - min)));
        const next = score();
        if (next < best - 1e-5) best = next;
        else obj[key] = old;
      }
    }
  }
}
console.log('after:  train', rms(train).toFixed(3), 'test', rms(test).toFixed(3));
console.log(JSON.stringify(MODEL, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(3)) : v), 2));
