import { type CatalogCar, type Duel, type Ghost, type Stage, decodeDuel, encodeDuel, simulate, tune } from "@402/core";

/** Особисті рекорди цього браузера: авто й Stage → код заїзду, той самий, що у викликах. */
const KEY = "best";
const id = (slug: string, stage: Stage) => `${slug}~${stage}`;

function book(): Record<string, string> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

/** Після зміни фізики старий рекорд не відкриється: decodeDuel перевіряє час. */
export function loadBest(car: CatalogCar, stage: Stage): Duel | null {
  const code = book()[id(car.slug, stage)];
  return typeof code === "string" ? decodeDuel(code, [car]) : null;
}

export function saveBest(ghost: Ghost, quarterMile: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...book(), [id(ghost.slug, ghost.stage)]: encodeDuel(ghost, quarterMile) }));
  } catch {
    // Сховище повне або закрите: рекорд живе до перезавантаження
  }
}

/** Скільки можна втратити на старті й передачах проти ідеального заїзду, с */
const MEDALS = [
  { icon: "🥇", name: "Золото", goal: "золота", loss: 0.35 },
  { icon: "🥈", name: "Срібло", goal: "срібла", loss: 0.5 },
  { icon: "🥉", name: "Бронза", goal: "бронзи", loss: 0.75 },
];

export function medalFor(loss: number) {
  const at = MEDALS.findIndex((m) => loss <= m.loss);
  const next = at < 0 ? MEDALS[MEDALS.length - 1] : MEDALS[at - 1];
  // Округлення вгору: «0.00 до золота» нічого не каже
  return { medal: MEDALS[at], next: next && { goal: next.goal, gap: Math.max(0.01, Math.ceil((loss - next.loss) * 100) / 100) } };
}

/** Найкраща медаль кожного авто, для гаража. */
export function medals(cars: CatalogCar[]) {
  const found = new Map<string, string>();
  const losses = new Map<string, number>();
  for (const key of Object.keys(book())) {
    const [slug, stage] = key.split("~");
    const car = cars.find((c) => c.slug === slug);
    const best = car && loadBest(car, Number(stage) as Stage);
    if (!best) continue;
    const loss = best.total - simulate(tune(car, best.stage)).quarterMile;
    const { medal } = medalFor(loss);
    if (!medal || loss >= (losses.get(slug) ?? Infinity)) continue;
    losses.set(slug, loss);
    found.set(slug, medal.icon);
  }
  return found;
}
