import { type CatalogCar, type Launch, type Run, TICK } from "@402/core";
import { coast } from "./coast";
import type { CrowdSound, EngineSound } from "./engine-sound";
import type { Text } from "./i18n";
import type { Drive } from "./rivals";

export const LIGHTS = 3;
export const LIGHT_MS = 700;
/** Відрив, за якого спалахує фотофініш, с */
export const PHOTO_FINISH = 0.15;
/** Менша різниця на табло однакова */
export const DRAW = 0.005;

export type Phase = "idle" | "lights" | "running" | "done" | "foul" | "dnf";

export interface Frame {
  t: number;
  /** Де зараз був би власний рекорд, м */
  ghost?: number;
  /** Скільки секунд тримають газ перед стартом */
  held?: number;
  cars: { kmh: number; rpm: number; gear: number; x: number; spin: boolean; burnout?: boolean }[];
}

/** Живий заїзд поза React: цикл анімації не повинен залежати від рендерів. */
export interface Session {
  manual: boolean;
  runs: Run[];
  sounds: EngineSound[];
  crowd: CrowdSound | null;
  /** Натовп уже привітав старт і приїзд */
  cheered: 0 | 1 | 2;
  lastGears: number[];
  /** Коли засвітився перший жовтий і коли буде зелений, мс */
  begin: number;
  /** Перший жовтий гравця: у «Вгадай свій час» повільніший суперник рушає раніше */
  tree: number;
  green: number;
  /** Реакція суперника, с */
  rival: number;
  lightsOn: number;
  /** Через скільки секунд після зеленого рушив гравець; null, поки стоїть */
  reaction: number | null;
  /** Коли гравець затиснув газ перед стартом, мс */
  held: number | null;
  raf: number;
  /** Водій суперника у вільному заїзді */
  drive: Drive | null;
  /** Особистий рекорд їде поруч рискою на смузі */
  ghost: Run | null;
  /** Обидва перетнули фініш і гальмують */
  done: boolean;
  /** Перший заїзд: світлофор чекає на гравця, а зарано відпущений газ не фальстарт */
  coach: boolean;
  /** Щоб зелений у заїзді з підказками не можна було вивчити, мс */
  jitter: number;
  /** Ідеальні старт і передачі поспіль та ідеальні передачі всього */
  combo: number;
  perfect: number;
}

/** offsets: затримка старту кожного авто, щоб знати, скільки минуло після його фінішу */
export const snapshot = (runs: Run[], t: number, offsets = [0, 0]): Frame => ({
  t,
  cars: runs.map((run, i) => {
    const { state: s } = run;
    if (run.finished) return coast(run, t - offsets[i] - s.tick * TICK);
    return { kmh: s.v * 3.6, rpm: s.rpm, gear: s.gear + 1, x: s.x, spin: s.wheelspin };
  }),
});

export const NOTES = {
  perfect: ["Ідеально", "Perfect"],
  limiter: ["Пізно: відсічка", "Too late: rev limiter"],
  early: ["Зарано", "Too early"],
  late: ["Запізно", "Too late"],
  lowRevs: ["Замало обертів", "Not enough revs"],
  launch: ["Ідеальний старт!", "Perfect launch!"],
  wheelspin: ["Забагато: буксує", "Too many revs: wheelspin"],
  jumped: ["Зарано! Затисни ще раз і тримай до зеленого", "Too early! Press again and hold until green"],
} as const satisfies Record<string, Text>;
export type Note = keyof typeof NOTES;

export const LAUNCH_NOTES: Record<Launch, Note | null> = { 0: null, 1: "lowRevs", 2: "launch", 3: "wheelspin" };

export function gradeShift(rpm: number, ideal: number, redline: number): Note {
  if (rpm > redline - 40) return "limiter";
  const diff = rpm - ideal;
  if (Math.abs(diff) <= redline * 0.035) return "perfect";
  return diff < 0 ? "early" : "late";
}

/** Останнє влучання: n міняється щоразу, щоб анімація почалася знову */
export interface Hit {
  n: number;
  combo: number;
  kind: "launch" | "shift";
}

export interface Finish {
  reaction: number;
  rival: number;
  runs: Run[];
  /** Фора гравця, с; менше нуля, якщо вона в суперника */
  head: number;
  /** Названий час у «Вгадай свій час» */
  dial: number | null;
  /** Особистий рекорд до цього заїзду */
  before: number | null;
  perfect: number;
}

/** Хто виграв і на скільки. */
export function scoreOf(finish: Finish) {
  const results = finish.runs.map((r) => r.result());
  const totals = results.map((r, i) => r.quarterMile + (i ? finish.rival : finish.reaction));
  // Проїхати швидше за названий час не можна: інакше всі називали б повільніший
  const breakout = finish.dial !== null && results[0].quarterMile < finish.dial - 0.0005;
  const gap = Math.abs(totals[0] - totals[1]);
  return { results, totals, gap, draw: gap < DRAW, breakout, won: totals[0] < totals[1] && !breakout };
}
export type Score = ReturnType<typeof scoreOf>;

export const isElectric = (car: CatalogCar) => car.engine.fuel === "electric";
