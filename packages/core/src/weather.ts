import type { EngineSpec, Tyre } from './types';

export type Weather = 'clear' | 'cool' | 'heat' | 'rain' | 'snow';
/** Порядок входить у код виклику: нові режими лише в кінець */
export const WEATHERS: readonly Weather[] = ['clear', 'cool', 'heat', 'rain', 'snow'];

interface Conditions {
  celsius: number;
  /** Густина повітря, кг/м³: 353 / (273 + t) */
  air: number;
  /**
   * Потужність відносно +20 °C за поправками ISO 1585: бензин T^0.6, дизель T^0.45
   * (турбодизель T^1.5 з найменшим множником двигуна 0.3). Числа пораховані наперед: степінь у циклі
   * міг би дати різний результат у різних браузерах. У дощ пара витісняє ще 0.7 кПа сухого повітря з 99.
   */
  petrol: number;
  diesel: number;
  /** Частка сухого зчеплення. Спортивна гума любить тепло й гірше відводить воду. */
  grip: Record<Tyre, number>;
  /** На снігу всі на однаковій зимовій гумі: коефіцієнт замість гуми авто */
  winterGrip?: number;
  /** Опір коченню */
  rolling: number;
}

/**
 * Ясно: умови, за яких модель звірена із заводськими даними, тут нічого не змінюється.
 * Зчеплення й опір в інших режимах це типові наближені значення, спільні для всіх авто.
 */
export const CONDITIONS: Record<Weather, Conditions> = {
  clear: { celsius: 20, air: 1.2, petrol: 1, diesel: 1, grip: { touring: 1, sport: 1, performance: 1 }, rolling: 0.011 },
  cool: { celsius: 8, air: 1.256, petrol: 1.025, diesel: 1.019, grip: { touring: 1, sport: 0.97, performance: 0.94 }, rolling: 0.0115 },
  heat: { celsius: 36, air: 1.142, petrol: 0.969, diesel: 0.976, grip: { touring: 0.95, sport: 0.97, performance: 0.99 }, rolling: 0.0105 },
  rain: { celsius: 15, air: 1.225, petrol: 1.001, diesel: 1.005, grip: { touring: 0.78, sport: 0.74, performance: 0.7 }, rolling: 0.018 },
  snow: { celsius: -4, air: 1.312, petrol: 1.05, diesel: 1.037, grip: { touring: 1, sport: 1, performance: 1 }, winterGrip: 0.38, rolling: 0.022 },
};

export const powerIn = (weather: Weather, { fuel }: EngineSpec) => (fuel === 'electric' ? 1 : CONDITIONS[weather][fuel]);
