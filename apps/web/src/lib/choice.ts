import type { CatalogCar, Stage } from "@402/core";

/** Останнє обране авто й суперник: вибір не губиться між сторінками й після оновлення. */
export interface Side {
  slug: string;
  stage: Stage;
}
const KEYS = ["car", "rival"] as const;

export function loadSide(i: 0 | 1, cars: CatalogCar[]): Side | null {
  try {
    const [slug, stage] = (localStorage.getItem(KEYS[i]) ?? "").split("~");
    return cars.some((c) => c.slug === slug) && /^[012]$/.test(stage) ? { slug, stage: Number(stage) as Stage } : null;
  } catch {
    return null;
  }
}

export function saveSide(i: 0 | 1, { slug, stage }: Side) {
  try {
    localStorage.setItem(KEYS[i], `${slug}~${stage}`);
  } catch {
    // Сховище закрите: вибір живе, поки відкрита сторінка
  }
}
