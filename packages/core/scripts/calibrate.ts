import { simulate } from '../src';
import { catalog } from '../src/catalog';

const f = (n: number | null | undefined) => (n == null ? '-' : n.toFixed(2));
const rows = catalog.map((car) => {
  const r = simulate(car, { until200: true });
  return { car, r, diff: r.zeroTo100! - car.factory.zeroTo100 };
});
console.table(
  rows
    .sort((a, b) => a.r.quarterMile - b.r.quarterMile)
    .map(({ car, r, diff }) => ({
      car: `${car.make} ${car.generation} ${car.name}`,
      factory100: f(car.factory.zeroTo100), sim100: f(r.zeroTo100), diff: f(diff),
      factory200: f(car.factory.zeroTo200), sim200: f(r.zeroTo200), '402m': f(r.quarterMile), trap: r.trapKmh.toFixed(0),
    })),
);
const rms = Math.sqrt(rows.reduce((s, x) => s + x.diff ** 2, 0) / rows.length);
console.log(`${rows.length} авто, RMS 0-100: ${rms.toFixed(3)} с, у межах 0.3 с: ${rows.filter((x) => Math.abs(x.diff) <= 0.3).length}`);
