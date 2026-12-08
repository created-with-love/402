import { describe, expect, it } from 'vitest';
import { CONDITIONS, decodeDuel, encodeDuel, simulate, WEATHERS } from '../src';
import { catalog } from '../src/catalog';

const time = (slug: string, weather: (typeof WEATHERS)[number]) => simulate(catalog.find((c) => c.slug === slug)!, { weather });

describe('погода', () => {
  it('числа відповідають формулам', () => {
    for (const w of WEATHERS) {
      const { celsius, air, petrol, diesel } = CONDITIONS[w];
      const t = 273.15 + celsius;
      // Частка сухого повітря: у дощ його витісняє водяна пара
      const dry = w === 'rain' ? 1 - 0.7 / 99 : 1;
      expect(Math.abs(air - 353 / t), w).toBeLessThan(0.01);
      expect(Math.abs(petrol - (293.15 / t) ** 0.6 * dry ** 1.2), w).toBeLessThan(0.003);
      expect(Math.abs(diesel - (293.15 / t) ** 0.45 * dry ** 0.21), w).toBeLessThan(0.003);
    }
  });
  it('кожне авто доїжджає, у дощ повільніше, у сніг найповільніше', () => {
    for (const car of catalog) {
      const [clear, , , rain, snow] = WEATHERS.map((weather) => simulate(car, { weather }).quarterMile);
      expect(rain, car.slug).toBeGreaterThan(clear);
      expect(snow, car.slug).toBeGreaterThan(rain);
      expect(snow, car.slug).toBeLessThan(35);
    }
  });
  it('холодне повітря додає швидкості на фініші, спека забирає', () => {
    const [clear, cool, heat] = (['clear', 'cool', 'heat'] as const).map((w) => time('bmw-3-series-f30-340i', w).trapKmh);
    expect(cool).toBeGreaterThan(clear);
    expect(heat).toBeLessThan(clear);
  });
  it('повний привід у дощ втрачає менше за задній', () => {
    const loss = (slug: string) => time(slug, 'rain').quarterMile - time(slug, 'clear').quarterMile;
    expect(loss('bmw-3-series-f30-340i-xdrive')).toBeLessThan(loss('bmw-3-series-f30-340i'));
  });
  it('виклик пам\'ятає погоду, а підмінена погода не проходить', () => {
    const slug = 'bmw-3-series-f30-340i';
    for (const weather of WEATHERS) {
      const r = time(slug, weather);
      const code = encodeDuel({ slug, stage: 0, reaction: 0.2, shiftTicks: r.shiftTicks, weather }, r.quarterMile);
      expect(decodeDuel(code, catalog)?.weather).toBe(weather);
      if (weather !== 'clear') expect(decodeDuel(`${code.slice(0, -1)}${(WEATHERS.indexOf(weather) % 4) + 1}`, catalog)).toBeNull();
    }
  });
});
