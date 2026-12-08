import type { CatalogCar, Stage } from "@402/core";
import type { Rim } from "./car-models";

/** Своя машина: справжнє авто з каталогу у власному вигляді. На фізику впливає лише Stage. */
export interface Look {
  slug: string;
  stage: Stage;
  paint: number;
  rim: number;
  rimColor: number;
  stripe: number;
  roof: number;
  wing: number;
  low: number;
  glow: number;
  name: string;
}

type Choice = readonly [name: string, value: string | null];

export const PAINTS: readonly Choice[] = [
  ["Графіт", "#3a414b"], ["Чорний", "#101218"], ["Червоний", "#8f0514"], ["Нічний синій", "#0a2360"], ["Помаранчевий", "#d94a00"],
  ["Жовтий", "#e0a800"], ["Отруйний зелений", "#3f9e0a"], ["Британський зелений", "#06351f"], ["Фіолетовий", "#45107d"], ["Білий", "#e6eaf0"],
];
/** null лишає заводське */
export const RIMS: readonly (readonly [string, Rim | null])[] = [
  ["Заводські", null], ["П'ять променів", "star"], ["Подвійні", "double"], ["Сітка", "mesh"], ["Десять спиць", "multi"], ["Ігрек", "y"], ["Турбіна", "blade"],
];
export const RIM_COLORS: readonly Choice[] = [["Заводський", null], ["Золото", "#d8a638"], ["Чорний", "#2a2d34"], ["Срібло", "#dfe4ea"], ["Бронза", "#9a5f2c"], ["Червоний", "#c3121f"], ["Білий", "#f7f8fa"]];
export const STRIPES: readonly Choice[] = [["Без смуги", null], ["Біла", "#f2f4f8"], ["Чорна", "#08090c"], ["Червона", "#d3121f"], ["Помаранчева", "#ff5a1f"]];
export const ROOFS: readonly Choice[] = [["Заводський", null], ["Чорний", "#08090b"], ["Білий", "#dfe3e9"]];
export const WINGS: readonly Choice[] = [["Заводське", null], ["Без крила", "off"], ["Велике крило", "on"]];
export const LOWS: readonly Choice[] = [["Заводська", null], ["Нижче", "0.025"], ["На асфальті", "0.055"]];
export const GLOWS: readonly Choice[] = [["Колір доріжки", null], ["Синя", "#2f7bff"], ["Фіолетова", "#a53cff"], ["Зелена", "#2fe06a"], ["Червона", "#ff2a35"], ["Біла", "#dfe9ff"]];

/** Порядок цифр у коді. Нові варіанти додавати лише в кінець списків, інакше старі посилання зміняться. */
export const PARTS = { paint: PAINTS, rim: RIMS, rimColor: RIM_COLORS, stripe: STRIPES, roof: ROOFS, wing: WINGS, low: LOWS, glow: GLOWS } as const;
export type Part = keyof typeof PARTS;
const ORDER = Object.keys(PARTS) as Part[];

export const NAME_MAX = 20;
/** Ім'я бачать інші, тож лише літери, цифри, пробіл і кілька знаків. */
export const cleanName = (text: string) => [...text.normalize("NFC").replace(/[^\p{L}\p{N} .'’-]/gu, "").replace(/\s+/g, " ").trimStart()].slice(0, NAME_MAX).join("");

export const plainLook = (slug: string): Look => ({ slug, stage: 0, paint: 2, rim: 0, rimColor: 0, stripe: 0, roof: 0, wing: 0, low: 0, glow: 0, name: "" });

/** формат~авто~stage~вигляд~ім'я. Пробіли в імені стають «_», решту кодує URLSearchParams. */
export const encodeLook = (l: Look) => ["1", l.slug, l.stage, ORDER.map((p) => l[p].toString(36)).join(""), l.name.trim().replaceAll(" ", "_")].join("~");

/** Код приходить з адреси або від інших гравців, тож перевіряється повністю. */
export function decodeLook(code: unknown, cars?: CatalogCar[]): Look | null {
  if (typeof code !== "string" || code.length > 200) return null;
  const [format, slug, stage, picks, rawName = "", ...rest] = code.split("~");
  if (format !== "1" || rest.length || !/^[a-z0-9-]{1,90}$/.test(slug ?? "") || !/^[012]$/.test(stage ?? "") || !/^[0-9a-z]+$/.test(picks ?? "") || picks.length !== ORDER.length) return null;
  if (cars && !cars.some((c) => c.slug === slug)) return null;
  const name = rawName.replaceAll("_", " ");
  if (cleanName(name) !== name) return null;
  const look = { ...plainLook(slug), stage: Number(stage) as Stage, name };
  for (const [i, part] of ORDER.entries()) {
    const value = parseInt(picks[i], 36);
    if (value >= PARTS[part].length) return null;
    look[part] = value;
  }
  return look;
}

const KEY = "my-car";
export function loadMine(cars: CatalogCar[]): Look | null {
  try {
    return decodeLook(localStorage.getItem(KEY), cars);
  } catch {
    return null;
  }
}
export function saveMine(look: Look) {
  try {
    localStorage.setItem(KEY, encodeLook(look));
    return true;
  } catch {
    return false;
  }
}

export const lookParam = (look: Look) => encodeURIComponent(encodeLook(look));
