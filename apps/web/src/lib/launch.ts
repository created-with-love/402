import type { CatalogCar, Launch, Weather } from "@402/core";

/** За скільки секунд утримання газу стрілка доходить до відсічки */
export const FULL_REV = 2.8;

/** Вдалі оберти, від і до, як час утримання. Повний привід пробачає більше, електро майже все. */
export function revZone(car: CatalogCar, weather: Weather): [number, number] {
  const [from, to] = car.engine.fuel === "electric" ? [0.5, 2.4] : car.drivetrain === "AWD" ? [0.9, 2.4] : car.drivetrain === "FWD" ? [0.9, 2.2] : [0.9, 2.1];
  // Що слизькіше, то менше треба обертів
  const ease = weather === "snow" ? 0.6 : weather === "rain" ? 0.8 : 1;
  return [from * ease, to * ease];
}

/** Короткий дотик після зеленого це звичайний старт без ризику й без бонусу. */
const TAP = 0.3;

export function launchOf(car: CatalogCar, held: number, weather: Weather): Launch {
  const [from, to] = revZone(car, weather);
  return held < TAP ? 0 : held < from ? 1 : held <= to ? 2 : 3;
}

export const LAUNCH_NOTE = ["", "Замало обертів", "Ідеальний старт!", "Забагато: буксує"] as const;
