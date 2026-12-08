import { type Run, QUARTER_MILE } from "@402/core";

/** Де зупиняються після фінішу: там бар, діджей і вболівальники. Найшвидшому авто каталогу треба 233 м. */
export const PARTY = QUARTER_MILE + 236;
/** Спокійне гальмування, м/с², і час, поки нога переходить на гальмо. На слизькому м'якше */
const BRAKE = { clear: 7, cool: 7, heat: 7, rain: 5, snow: 2.8 } as const;
const PEDAL = 0.35;
const IDLE = 850;

/** Авто після фінішу: накат, гальмування й передачі вниз аж до вечірки. since у секундах від фінішної лінії. */
export function coast(run: Run, since: number) {
  const { v: v0, gear: top } = run.state;
  const room = PARTY - QUARTER_MILE;
  // Повільніше авто довше котиться, швидке гальмує сильніше: зупинка в усіх одна
  const brake = Math.max(BRAKE[run.weather], (v0 * v0) / 2 / (room - v0 * PEDAL));
  const roll = (room - (v0 * v0) / 2 / brake) / v0;
  const braking = Math.min(Math.max(0, since - roll), v0 / brake);
  const v = v0 - brake * braking;
  const x = QUARTER_MILE + v0 * Math.min(Math.max(0, since), roll) + v0 * braking - (brake * braking ** 2) / 2;

  const { gearbox, finalDrive, wheelRadiusM, engine } = run.car;
  const rpmIn = (gear: number) => (v / (2 * Math.PI * wheelRadiusM)) * 60 * gearbox.ratios[gear] * finalDrive;
  let gear = top;
  while (gear > 0 && rpmIn(gear) < engine.redline * 0.35) gear--;
  const idle = engine.fuel === "electric" ? 0 : IDLE;
  return { kmh: Math.max(0, v * 3.6), x, gear: gear + 1, rpm: Math.max(idle, Math.min(engine.redline, rpmIn(gear))), spin: false, braking: since > roll };
}

/** Наскільки авто близько до глядачів, від 0 до 1: біля старту й на вечірці. */
export const nearCrowd = (x: number) => Math.max(0, Math.min(1, x < PARTY / 2 ? 1 - x / 70 : (x - PARTY + 90) / 70));

/** Наскільки близько сцена з діджеєм, від 0 біля фінішу до 1 на вечірці. */
export const nearStage = (x: number) => Math.max(0, Math.min(1, (x - QUARTER_MILE + 15) / (PARTY - QUARTER_MILE + 5)));

/** Швидкість часу: біля фінішу сповільнення, а в щільному фініші ще сильніше. */
export function pace(me: number, rival: number) {
  const lead = Math.max(me, rival);
  if (Math.abs(me - rival) < 4 && lead > QUARTER_MILE - 8 && Math.min(me, rival) < QUARTER_MILE) return 0.18;
  return me > QUARTER_MILE - 6 && me < QUARTER_MILE + 20 ? 0.32 : 1;
}
