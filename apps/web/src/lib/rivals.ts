import { type Launch, type Run, TICK } from "@402/core";
import type { Text } from "./i18n";

/** Хто за кермом суперника. Авто те саме, різняться лише реакція, старт і передачі. */
export interface Driver {
  id: string;
  name: Text;
  about: Text;
  /** Реакція від і до, с */
  reaction: [number, number];
  launch: Launch[];
  /** На скільки секунд може проґавити передачу, від і до */
  late: [number, number];
  /** Як часто помиляється на передачі, від 0 до 1 */
  slips: number;
  won: Text;
  lost: Text;
}

export const DRIVERS: Driver[] = [
  { id: "nervous", name: ["Нервовий", "Jumpy"], about: ["зривається миттєво, але псує передачі", "launches instantly but botches the shifts"], reaction: [0.12, 0.18], launch: [0], late: [0.35, 0.9], slips: 0.85, won: ["Оце я зірвався, га?!", "Did you see that launch?!"], lost: ["Та це коробка! Коробка винна!", "It's the gearbox! Blame the gearbox!"] },
  { id: "grandpa", name: ["Дід", "Grandpa"], about: ["спершу подумає, зате передачі ідеальні", "thinks first, but shifts perfectly"], reaction: [0.42, 0.55], launch: [0, 2], late: [0, 0], slips: 0, won: ["Поспішати треба вміти.", "Hurrying is an art."], lost: ["Я ще окуляри не вдягнув.", "I hadn't put my glasses on yet."] },
  { id: "rookie", name: ["Новачок", "Rookie"], about: ["вчора отримав права", "got a licence yesterday"], reaction: [0.32, 0.55], launch: [1, 3, 0], late: [0.2, 0.6], slips: 0.9, won: ["Ого, я що, виграв?", "Wait, did I win?"], lost: ["А де тут третя?", "Where's third gear?"] },
  { id: "pro", name: ["Профі", "Pro"], about: ["майже не помиляється", "hardly ever slips up"], reaction: [0.19, 0.25], launch: [0, 2], late: [0, 0.05], slips: 0.3, won: ["Просто робота.", "Just doing my job."], lost: ["Гарний заїзд. Ще раз?", "Good run. Again?"] },
];

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

/** Один заїзд водія: усі помилки визначені наперед. */
export interface Drive {
  driver: Driver;
  reaction: number;
  launch: Launch;
  /** Запізнення на кожній передачі, с */
  late: number[];
}

export function planDrive(choice: string | null, gears: number): Drive {
  const driver = DRIVERS.find((d) => d.id === choice) ?? DRIVERS[Math.floor(Math.random() * DRIVERS.length)];
  return {
    driver,
    reaction: Math.round(between(driver.reaction) * 1000) / 1000,
    launch: driver.launch[Math.floor(Math.random() * driver.launch.length)],
    late: Array.from({ length: gears }, () => (Math.random() < driver.slips ? between(driver.late) : 0)),
  };
}

/** Крок суперника: коли час перемикати, водій ще зволікає свої частки секунди. */
export function stepDriver(run: Run, drive: Drive, ready: { gear: number; tick: number }) {
  const { state } = run;
  // Першу передачу перемикає модель: там оберти тримає зчеплення
  if (state.gear === 0 || !drive.late[state.gear]) return run.step(true);
  if (state.shiftLeft <= 0 && state.rpm >= run.shiftPoints[state.gear]) {
    if (ready.gear !== state.gear) Object.assign(ready, { gear: state.gear, tick: state.tick });
    if ((state.tick - ready.tick) * TICK >= drive.late[state.gear]) run.shiftUp();
  }
  run.step(false);
}
