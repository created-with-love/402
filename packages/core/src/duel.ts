import { type Launch, type RunResult, simulate } from './physics';
import { type Stage, tune } from './tuning';
import type { CatalogCar } from './types';
import { type Weather, WEATHERS } from './weather';

/** Записаний заїзд: цього досить, щоб повторити його точно. */
export interface Ghost {
  slug: string;
  stage: Stage;
  /** Секунди від зеленого до старту */
  reaction: number;
  shiftTicks: number[];
  launch?: Launch;
  weather?: Weather;
}

export interface Duel extends Ghost {
  result: RunResult;
  /** Реакція разом із 402 м: цей час треба побити */
  total: number;
}

const FORMAT = '1';
const MAX_REACTION_MS = 10_000;

/** Код для адреси: формат~авто~stage~реакція мс~перемикання~час мс[~старт[~погода]]. Усі символи безпечні в URL. */
export function encodeDuel({ slug, stage, reaction, shiftTicks, launch, weather = 'clear' }: Ghost, quarterMile: number) {
  const sky = WEATHERS.indexOf(weather);
  return [FORMAT, slug, stage, Math.round(reaction * 1000), shiftTicks.map((t) => t.toString(36)).join('.'), Math.round(quarterMile * 1000), ...(launch || sky ? [launch ?? 0] : []), ...(sky ? [sky] : [])].join('~');
}

/**
 * Код приходить з адреси, тож перевіряється повністю. Час рахує фізика, а не автор посилання;
 * якщо він не збігся із записаним, модель або каталог відтоді змінилися і виклик уже нечесний.
 */
export function decodeDuel(code: string, cars: CatalogCar[]): Duel | null {
  if (code.length > 300) return null;
  const parts = code.split('~');
  if (parts.length < 6 || parts.length > 8 || parts[0] !== FORMAT) return null;
  const [, slug, stageText, reactionText, ticksText, timeText, launchText = '0', skyText = '0'] = parts;
  const car = cars.find((c) => c.slug === slug);
  if (!car || !/^[012]$/.test(stageText) || !/^\d{1,5}$/.test(reactionText) || !/^\d{1,5}$/.test(timeText) || !/^[0-3]$/.test(launchText) || !/^[0-4]$/.test(skyText) || !/^([0-9a-z]{1,4}(\.[0-9a-z]{1,4})*)?$/.test(ticksText)) return null;
  const stage = Number(stageText) as Stage;
  const launch = Number(launchText) as Launch;
  const weather = WEATHERS[Number(skyText)];
  const reaction = Number(reactionText) / 1000;
  const shiftTicks = ticksText ? ticksText.split('.').map((t) => parseInt(t, 36)) : [];
  if (Number(reactionText) > MAX_REACTION_MS || shiftTicks.length >= car.gearbox.ratios.length || shiftTicks.some((t, i) => i > 0 && t <= shiftTicks[i - 1])) return null;
  try {
    const result = simulate(tune(car, stage), { shiftTicks, launch, weather });
    if (Math.round(result.quarterMile * 1000) !== Number(timeText)) return null;
    return { slug, stage, reaction, shiftTicks, launch, weather, result, total: result.quarterMile + reaction };
  } catch {
    // Заїзд так і не доїхав до фінішу
    return null;
  }
}
