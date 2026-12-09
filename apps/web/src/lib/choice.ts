import type { CatalogCar, Stage } from "@402/core";

/** Останнє обране авто й суперник: вибір не губиться між сторінками й після оновлення. */
export interface Side {
  slug: string;
  stage: Stage;
}
/** Ключі в localStorage і назви cookie: з cookie сервер одразу малює обрані авто, без підміни після завантаження */
export const SIDE_KEYS = ["car", "rival"] as const;

/** "slug~stage" → вибір, якщо таке авто є в каталозі */
export function parseSide(value: string | null | undefined, cars: CatalogCar[]): Side | null {
  const [slug, stage] = (value ?? "").split("~");
  return cars.some((c) => c.slug === slug) && /^[012]$/.test(stage) ? { slug, stage: Number(stage) as Stage } : null;
}

export function loadSide(i: 0 | 1, cars: CatalogCar[]): Side | null {
  try {
    return parseSide(localStorage.getItem(SIDE_KEYS[i]), cars);
  } catch {
    return null;
  }
}

export function saveSide(i: 0 | 1, { slug, stage }: Side) {
  document.cookie = `${SIDE_KEYS[i]}=${slug}~${stage}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem(SIDE_KEYS[i], `${slug}~${stage}`);
  } catch {
    // Сховище закрите: вибір живе, поки відкрита сторінка
  }
}
