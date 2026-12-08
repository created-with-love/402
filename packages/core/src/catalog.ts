import { CAR_ROWS, ENGINE_ROWS, GEARBOX_ROWS } from './catalog-data';
import type { CatalogCar, CurvePoint, Drivetrain, EngineSpec, Fuel, GearboxKind, GearboxSpec, Tyre } from './types';

const DRIVER_IN_EU_MASS = 75;
const KW_TO_NM = 9549.3;

const rows = (text: string) =>
  text.trim().split('\n').map((line) => line.split('|').map((cell) => cell.trim()));
const num = (cell: string) => {
  const n = Number(cell.replace('~', ''));
  if (!Number.isFinite(n)) throw new Error(`Bad number in catalog: "${cell}"`);
  return n;
};
/** "240 @ 5500-6500" → [240, 5500, 6500] */
const peak = (cell: string) => {
  const [value, range = '0'] = cell.split('@').map((s) => s.trim());
  const [from, to = from] = range.split('-');
  return [num(value), num(from), num(to)] as const;
};

/** Крива моменту з заводських «полиць»: момент X Нм у діапазоні, потужність Y кВт у діапазоні. */
function buildCurve(fuel: Fuel, turbo: boolean, power: string, torque: string, redline: number): CurvePoint[] {
  const [kw, p0, p1] = peak(power);
  const [nm, t0, t1] = peak(torque);
  const at = (rpm: number, share = 1) => Math.min(nm, Math.round((kw * share * KW_TO_NM) / rpm));
  if (fuel === 'electric') {
    const base = Math.round((kw * KW_TO_NM) / nm);
    return [[0, nm], [base, nm], [7000, at(7000, 0.99)], [9000, at(9000, 0.95)], [12000, at(12000, 0.78)], [redline, at(redline, 0.48)]];
  }
  const points: CurvePoint[] = [[1000, Math.round(nm * (turbo ? 0.55 : 0.68))]];
  if (!turbo && t0 > 2200) points.push([2000, Math.round(nm * 0.82)]);
  points.push([t0, nm]);
  if (t1 > t0) points.push([t1, nm]);
  // Між полицями потужність росте плавно; лінійний момент давав би зайвий горб
  const last = points[points.length - 1][0];
  if (p0 - last > 600) {
    const mid = Math.round((last + p0) / 2);
    const kwLast = (nm * last) / KW_TO_NM;
    points.push([mid, at(mid, (kwLast + (kw - kwLast) * (turbo ? 0.65 : 0.6)) / kw)]);
  }
  if (p0 > last) points.push([p0, at(p0)]);
  if (p1 > Math.max(p0, last)) points.push([p1, at(p1)]);
  const end = points[points.length - 1][0];
  if (redline > end) points.push([redline, at(redline, redline - end < 200 ? 0.99 : fuel === 'diesel' ? 0.8 : 0.93)]);
  return points;
}

const engines = new Map<string, EngineSpec>(
  rows(ENGINE_ROWS).map(([code, name, cylinders, fuel, aspiration, power, torque, redline]) => [
    code,
    {
      code,
      name,
      cylinders: num(cylinders),
      fuel: fuel as Fuel,
      turbo: aspiration === 'T',
      powerKw: peak(power)[0],
      torqueNm: peak(torque)[0],
      redline: num(redline),
      curve: buildCurve(fuel as Fuel, aspiration === 'T', power, torque, num(redline)),
    },
  ]),
);

const gearboxes = new Map<string, GearboxSpec>(
  rows(GEARBOX_ROWS).map(([code, name, kind, ratios]) => [
    code,
    { code, name, kind: kind as GearboxKind, ratios: ratios.split(' ').map(num) },
  ]),
);

function need<T>(map: Map<string, T>, key: string): T {
  const value = map.get(key);
  if (!value) throw new Error(`Unknown catalog reference: ${key}`);
  return value;
}

const slugify = (...parts: string[]) =>
  parts.join(' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function buildCatalog(): CatalogCar[] {
  const cars: CatalogCar[] = [];
  let body: string[] = [];
  for (const row of rows(CAR_ROWS)) {
    if (row[0].startsWith('@')) {
      body = [row[0].slice(1).trim(), ...row.slice(1)];
      continue;
    }
    const [make, model, generation, article, cd, area, radius, frontWeight, bodyTyre] = body;
    const [name, year, engine, drive, drivetrain, mass, times, tyre = bodyTyre] = row;
    const [box, finalDrive] = drive.split(':');
    const [zeroTo100, zeroTo200] = times.split('/').map((s) => s.trim());
    const isSuv = /^([XQ]\d|Model Y|Grand Cherokee)/.test(model);
    const approx = ['передатні числа', 'аеродинаміка', 'форма кривої моменту'];
    if (mass.startsWith('~')) approx.unshift('маса');
    if (zeroTo100.startsWith('~')) approx.unshift('паспортний 0-100');
    cars.push({
      slug: slugify(make, model, generation, name),
      make,
      model,
      generation,
      name,
      year: num(year),
      engine: need(engines, engine),
      gearbox: need(gearboxes, box),
      drivetrain: drivetrain as Drivetrain,
      tyre: tyre as Tyre,
      finalDrive: num(finalDrive),
      massKg: num(mass) - DRIVER_IN_EU_MASS,
      cd: num(cd),
      frontalAreaM2: num(area),
      wheelRadiusM: num(radius),
      frontWeight: num(frontWeight),
      cgHeightRatio: isSuv ? 0.23 : 0.19,
      topSpeedKmh: 250,
      factory: { zeroTo100: num(zeroTo100), zeroTo200: zeroTo200 ? num(zeroTo200) : undefined },
      dataStatus: 'estimated',
      notes: `Наближено: ${approx.join(', ')}.`,
      sources: article === '-' ? [] : [`https://de.wikipedia.org/wiki/${article}`],
    });
  }
  return cars;
}

export const catalog: CatalogCar[] = buildCatalog();

/** Порядок для гаража: марка, модель, покоління за роком появи (а не за назвою кузова), потужність. */
export function sortCars(cars: CatalogCar[]): CatalogCar[] {
  const since = new Map<string, number>();
  const key = (c: CatalogCar) => `${c.make}/${c.model}/${c.generation}`;
  for (const c of cars) since.set(key(c), Math.min(c.year, since.get(key(c)) ?? Infinity));
  return [...cars].sort(
    (a, b) =>
      a.make.localeCompare(b.make) ||
      a.model.localeCompare(b.model) ||
      since.get(key(a))! - since.get(key(b))! ||
      a.engine.powerKw - b.engine.powerKw ||
      a.slug.localeCompare(b.slug),
  );
}
