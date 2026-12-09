import { powerKwAt } from './physics';
import type { CarSpec, CurvePoint, EngineSpec, Tyre } from './types';

/** 0 сток, 1 прошивка, 2 даунпайп, інтеркулер і прошивка */
export type Stage = 0 | 1 | 2;

/**
 * Скільки Нм тримає коробка. Наближено: межа одна на родину, тому ніколи не нижча за заводський момент авто.
 * Прошивка коробки додає 10%, посилене зчеплення у Stage 2 ще 15%.
 */
const GEARBOX_NM: Record<string, number> = {
  mt4: 350, zf3: 450, zf4: 520, zf5l: 350, zf5h: 620, zf5: 560, zf6: 650, zf8: 700, zf8g2: 750, zf8g3: 800, zf9: 450,
  mdct: 700, smg7: 550, stronic: 600, dsg7: 500, dsg6: 400,
  mt5: 450, mt5od: 350, mt5dog: 300, mt6: 550, mt6m: 600,
  at5t: 350, mt5t: 230, mt6t: 280, mt6d: 420, r154: 450, w58: 350, v160: 700, mt6b: 280,
  mz5: 280, mz6: 300, mz6d: 300, rx5: 450, mini6: 340, mini6b: 420, vw5: 230, vw6: 400,
  h5: 250, h6: 520, s2k6: 330, gr6: 850, z6: 500, sti6: 550, evo6: 480, sst6: 480,
  mt82: 650, fa10: 800, ff6: 520, fi6: 320, gm8: 900, c8dct: 850, pdk7: 650, pdk8: 800,
  p6: 520, mct7: 900, mct9: 1000, mb4: 600, amg8: 560, rs6mt: 450, psa5: 230, hy6: 450,
  hy8: 650, gr6mt: 480, t50: 220, at8t: 450, dw5: 190,
  tr6060: 900, tr6060c: 900, tr9070: 950,
};
const GEARBOX_MARGIN = [1, 1.1, 1.25] as const;
const GRIPPIER: Record<Tyre, Tyre> = { touring: 'sport', sport: 'performance', performance: 'performance' };

/**
 * Заміряні цілі тюнерів для конкретних моторів: [к.с., Нм] на Stage 1 і Stage 2, бензин 98.
 * Вони точніші за загальну формулу, тому мають перевагу над нею.
 */
const MEASURED: Record<string, Record<1 | 2, [ps: number, nm: number]>> = {
  // B58A (B58B30M0): 340i, 440i, 740i до рестайлінгу. Stage 2 без посиленого ПНТВ
  'b58-326': { 1: [425, 600], 2: [445, 620] },
};
const PS_TO_KW = 0.73549875;
const KW_TO_NM = 9549.3;

const clamp = (n: number, min: number, max: number) => (n < min ? min : n > max ? max : n);

/** Прирости потужності й моменту в частках. Що більше завод уже вичавив з літра, то менший запас. */
function gains({ code, fuel, turbo, name, powerKw, torqueNm }: EngineSpec, stage: 1 | 2): [power: number, torque: number] {
  if (fuel === 'electric') return [0, 0];
  const measured = MEASURED[code]?.[stage];
  if (measured) return [(measured[0] * PS_TO_KW) / powerKw - 1, measured[1] / torqueNm - 1];
  const second = stage === 2;
  if (/Kompressor/.test(name)) return second ? [0.26, 0.2] : [0.15, 0.12];
  if (!turbo) return second ? [0.07, 0.06] : [0.03, 0.04];
  // Частина потужності гібрида від електромотора, його прошивка не чіпає
  if (/Hybrid/.test(name)) return second ? [0.16, 0.12] : [0.1, 0.08];
  const perLitre = powerKw / parseFloat(name);
  const power = fuel === 'diesel' ? clamp(0.26 - 0.004 * (perLitre - 55), 0.14, 0.26) : clamp(0.3 - 0.005 * (perLitre - 65), 0.15, 0.3);
  return second ? [power + 0.1, power + 0.12] : [power, power + 0.02];
}

const peakKw = (curve: CurvePoint[]) => {
  let best = 0;
  for (let rpm = curve[0][0]; rpm <= curve[curve.length - 1][0]; rpm += 25) best = Math.max(best, powerKwAt(curve, rpm));
  return best;
};

export const tunable = (car: CarSpec) => car.engine.fuel !== 'electric';

/** Те саме авто після тюнінгу. Сток повертається без змін, тож калібрування моделі не зачеплене. */
export function tune<T extends CarSpec>(car: T, stage: Stage): T {
  if (!stage || !tunable(car)) return car;
  const { engine } = car;
  const [power, torque] = gains(engine, stage);
  const limit = Math.max(engine.torqueNm, (GEARBOX_NM[car.gearbox.code] ?? 0) * GEARBOX_MARGIN[stage]);
  // Перехід моменту в потужність дає невеликий горб, тож заміряний пік тримаємо стелею
  const measured = MEASURED[engine.code]?.[stage];
  const kwCap = measured ? measured[0] * PS_TO_KW : Infinity;

  // На полиці моменту діє приріст моменту, до піка потужності він плавно переходить у приріст потужності
  const shelfEnd = engine.curve.reduce((end, [rpm, nm]) => (nm === engine.torqueNm ? rpm : end), 0);
  const top = engine.curve.reduce((best, p) => (p[0] * p[1] > best[0] * best[1] ? p : best))[0];
  const curve = engine.curve.map(([rpm, nm]): CurvePoint => {
    const share = top > shelfEnd ? clamp((rpm - shelfEnd) / (top - shelfEnd), 0, 1) : 1;
    const cap = Math.min(limit, (kwCap * KW_TO_NM) / rpm);
    return [rpm, Math.round(Math.min(cap, nm * (1 + torque + (power - torque) * share)))];
  });

  return {
    ...car,
    tyre: stage === 2 ? GRIPPIER[car.tyre] : car.tyre,
    // Прошивка знімає електронний обмежувач 250 км/год
    topSpeedKmh: Math.max(car.topSpeedKmh, 320),
    engine: {
      ...engine,
      curve,
      torqueNm: Math.max(...curve.map(([, nm]) => nm)),
      powerKw: (engine.powerKw * peakKw(curve)) / peakKw(engine.curve),
    },
  };
}
