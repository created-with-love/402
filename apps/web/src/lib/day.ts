import { type CatalogCar, simulate } from "@402/core";

/** Найбільша різниця ідеальних часів у парі дня, с */
const CLOSE = 0.3;
const SLOWEST = 15;

export const hash = (text: string) => {
  let n = 2166136261;
  for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  // Без домішування сусідні дати дають сусідні авто
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  return (n ^ (n >>> 13)) >>> 0;
};

export const kyivDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date());

let cache: { key: string; pair: CatalogCar[] } | null = null;

/** Одна пара на день для всіх: різні марки, майже однаковий час. Без бази, лише з дати. */
export function dayPair(cars: CatalogCar[], date: string): CatalogCar[] {
  const key = `${date} ${cars.length}`;
  if (cache?.key === key) return cache.pair;
  const timed = cars
    .filter((c) => c.gearbox.kind !== "single")
    .map((car) => ({ car, time: simulate(car).quarterMile }))
    .filter((c) => c.time < SLOWEST)
    .sort((a, b) => (a.car.slug < b.car.slug ? -1 : 1));
  for (let salt = 0; salt < 100; salt++) {
    const first = timed[hash(`${date} a${salt}`) % timed.length];
    const rivals = timed.filter(({ car, time }) => car.make !== first.car.make && Math.abs(time - first.time) <= CLOSE);
    if (!rivals.length) continue;
    const pair = [first.car, rivals[hash(`${date} b${salt}`) % rivals.length].car];
    cache = { key, pair };
    return pair;
  }
  return cars.slice(0, 2);
}
