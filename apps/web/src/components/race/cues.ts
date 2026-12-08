import type { CatalogCar } from "@402/core";
import type { Text } from "@/lib/i18n";
import { type Frame, LIGHTS } from "@/lib/race-session";

/** Стрічка ламп уся червона від цієї частки обертів перемикання, як у ShiftLights */
const ALL_RED = 0.97;

const CUES = {
  ready: ["Готуйся", "Get ready"],
  press: ["Затисни газ і тримай", "Press and hold the gas"],
  hold: ["Тримай до зеленого", "Hold until green"],
  release: ["Відпускай!", "Release!"],
  gas: ["Газ!", "Go!"],
  wait: ["Чекай на всі червоні", "Wait for all red"],
  shift: ["Перемикай!", "Shift!"],
  last: ["Остання передача!", "Top gear, flat out!"],
  single: ["Одна передача: далі їде саме", "Single gear: it drives itself from here"],
} as const satisfies Record<string, Text>;

interface Moment {
  shown: Frame;
  lights: number;
  car: CatalogCar;
  shiftPoints: number[];
  /** Перший заїзд: підказки ще й про передачі */
  coaching: boolean;
}

const beforeLaunch = (held: boolean, lights: number) => (held ? (lights > LIGHTS ? "release" : "hold") : lights > LIGHTS ? "gas" : lights < LIGHTS ? "ready" : "press");

/** Велика підказка на трасі: до старту завжди, про передачі лише в першому заїзді. */
export function cueFor({ shown, lights, car, shiftPoints, coaching }: Moment) {
  const me = shown.cars[0];
  const gears = car.gearbox.ratios.length;
  const shiftNow = me.rpm >= ALL_RED * (shiftPoints[me.gear - 1] ?? Infinity);
  const cue =
    me.x === 0 && me.kmh === 0 ? beforeLaunch(shown.held !== undefined, lights)
    : !coaching ? null
    : gears === 1 ? "single" : me.gear >= gears ? "last" : shiftNow ? "shift" : "wait";
  return cue && { text: CUES[cue] as Text, hot: cue === "press" || cue === "release" || cue === "shift" || cue === "gas", keys: cue === "press" };
}

/** В електромобіля одна передача: після старту лишається тільки тримати газ. */
export const isIdlePedal = (shown: Frame, car: CatalogCar) => shown.cars[0].kmh > 0 && car.gearbox.ratios.length === 1;

const PEDAL: Record<ReturnType<typeof beforeLaunch>, Text> = { ...CUES, press: ["Тисни й тримай", "Press and hold"], hold: ["Тримай…", "Hold…"] };

/** Напис на кнопці газу. */
export function pedalText(shown: Frame, lights: number, car: CatalogCar): Text {
  if (isIdlePedal(shown, car)) return ["Газ до підлоги", "Flat out"];
  if (shown.cars[0].kmh > 0) return ["Передача ↑", "Shift ↑"];
  return PEDAL[beforeLaunch(shown.held !== undefined, lights)];
}
