import { type CatalogCar, simulate, type Weather } from "@402/core";
import { isLong } from "./car";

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

/** Погода дня, однакова для всіх, за порою року. */
export function dayWeather(date: string): Weather {
  const month = Number(date.slice(5, 7));
  const options: Weather[] = month === 12 || month < 3 ? ["cool", "snow", "cool", "snow"] : month > 5 && month < 9 ? ["clear", "heat", "rain", "heat"] : ["clear", "cool", "rain", "cool"];
  return options[(hash(`${date} weather`) >>> 9) % 4];
}

/** Лише slug: самі авто приходять мовою гравця */
let cache: { key: string; slugs: string[] } | null = null;

/** Одна пара на день для всіх: різні марки, майже однаковий час за погоди дня. Без бази, лише з дати. */
export function dayPair(cars: CatalogCar[], date: string): CatalogCar[] {
  const key = `${date} ${cars.length}`;
  if (cache?.key === key) return cache.slugs.map((slug) => cars.find((c) => c.slug === slug)!);
  const weather = dayWeather(date);
  const timed = cars
    // Довгі версії майже повторюють короткі, тож у парі дня їх немає
    .filter((c) => c.gearbox.kind !== "single" && !isLong(c))
    .filter((car) => simulate(car).quarterMile < SLOWEST)
    .map((car) => ({ car, time: simulate(car, { weather }).quarterMile }))
    .sort((a, b) => (a.car.slug < b.car.slug ? -1 : 1));
  for (let salt = 0; salt < 100; salt++) {
    const first = timed[hash(`${date} a${salt}`) % timed.length];
    const rivals = timed.filter(({ car, time }) => car.make !== first.car.make && Math.abs(time - first.time) <= CLOSE);
    if (!rivals.length) continue;
    const pair = [first.car, rivals[hash(`${date} b${salt}`) % rivals.length].car];
    cache = { key, slugs: pair.map((c) => c.slug) };
    return pair;
  }
  return cars.slice(0, 2);
}
