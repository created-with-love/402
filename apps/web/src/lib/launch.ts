import type { CatalogCar, Launch } from "@402/core";

/** За скільки секунд утримання газу стрілка доходить до відсічки */
export const FULL_REV = 2.8;

/** Вдалі оберти, від і до, як час утримання. Повний привід пробачає більше, електро майже все. */
export const revZone = (car: CatalogCar): [number, number] =>
  car.engine.fuel === "electric" ? [0.5, 2.4] : car.drivetrain === "AWD" ? [0.9, 2.4] : car.drivetrain === "FWD" ? [0.9, 2.2] : [0.9, 2.1];

/** Короткий дотик після зеленого це звичайний старт без ризику й без бонусу. */
const TAP = 0.3;

export function launchOf(car: CatalogCar, held: number): Launch {
  const [from, to] = revZone(car);
  return held < TAP ? 0 : held < from ? 1 : held <= to ? 2 : 3;
}

export const LAUNCH_NOTE = ["", "Замало обертів", "Ідеальний старт!", "Забагато: буксує"] as const;
