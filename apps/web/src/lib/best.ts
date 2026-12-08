import { type CatalogCar, type Duel, type Ghost, type Stage, type Weather, WEATHERS, decodeDuel, encodeDuel, simulate, tune } from "@402/core";
import type { Text } from "./i18n";

/** Особисті рекорди цього браузера: авто, Stage й погода → код заїзду, той самий, що у викликах. */
const KEY = "best";
/** Ясна погода без позначки: так записані старі рекорди */
const id = (slug: string, stage: Stage, weather: Weather = "clear") => `${slug}~${stage}${weather === "clear" ? "" : `~${weather}`}`;

function book(): Record<string, string> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

/** Після зміни фізики старий рекорд не відкриється: decodeDuel перевіряє час. */
export function loadBest(car: CatalogCar, stage: Stage, weather: Weather): Duel | null {
  const code = book()[id(car.slug, stage, weather)];
  return typeof code === "string" ? decodeDuel(code, [car]) : null;
}

export function saveBest(ghost: Ghost, quarterMile: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...book(), [id(ghost.slug, ghost.stage, ghost.weather)]: encodeDuel(ghost, quarterMile) }));
  } catch {
    // Сховище повне або закрите: рекорд живе до перезавантаження
  }
}

export interface Medal {
  icon: string;
  name: Text;
  /** «До золота» */
  goal: Text;
  /** Скільки можна втратити на старті й передачах проти ідеального заїзду, с */
  loss: number;
}
const MEDALS: Medal[] = [
  { icon: "🥇", name: ["Золото", "Gold"], goal: ["золота", "gold"], loss: 0.35 },
  { icon: "🥈", name: ["Срібло", "Silver"], goal: ["срібла", "silver"], loss: 0.5 },
  { icon: "🥉", name: ["Бронза", "Bronze"], goal: ["бронзи", "bronze"], loss: 0.75 },
];

export function medalFor(loss: number): { medal?: Medal; next?: { goal: Text; gap: number } } {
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
    const [slug, stage, sky = "clear"] = key.split("~");
    const car = cars.find((c) => c.slug === slug);
    const weather = WEATHERS.find((w) => w === sky);
    const best = car && weather && loadBest(car, Number(stage) as Stage, weather);
    if (!best) continue;
    const loss = best.total - simulate(tune(car, best.stage), { weather }).quarterMile;
    const { medal } = medalFor(loss);
    if (!medal || loss >= (losses.get(slug) ?? Infinity)) continue;
    losses.set(slug, loss);
    found.set(slug, medal.icon);
  }
  return found;
}
