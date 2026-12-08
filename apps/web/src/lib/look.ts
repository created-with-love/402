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
  size: number;
  caliper: number;
  exhaust: number;
  tint: number;
  kit: number;
  finish: number;
  vinyl: number;
  name: string;
}

type Choice = readonly [name: string, value: string | null];

export const PAINTS: readonly Choice[] = [
  ["Графіт", "#3a414b"], ["Чорний", "#101218"], ["Червоний", "#8f0514"], ["Нічний синій", "#0a2360"], ["Помаранчевий", "#d94a00"],
  ["Жовтий", "#e0a800"], ["Отруйний зелений", "#3f9e0a"], ["Британський зелений", "#06351f"], ["Фіолетовий", "#45107d"], ["Білий", "#e6eaf0"],
];
/** null лишає заводське */
export const RIMS: readonly (readonly [string, Rim | null])[] = [
  ["Заводські", null], ["П'ять променів", "star"], ["Подвійні", "double"], ["Сітка", "mesh"], ["Десять спиць", "multi"], ["Ігрек", "y"], ["Турбіна", "blade"], ["Шість променів", "six"], ["Глибока полиця", "deep"], ["Сніжинка", "snow"], ["Вихор", "vortex"], ["Турбофан", "fan"], ["Штамповка", "steel"],
];
export const RIM_COLORS: readonly Choice[] = [["Заводський", null], ["Золото", "#d8a638"], ["Чорний", "#2a2d34"], ["Срібло", "#dfe4ea"], ["Бронза", "#9a5f2c"], ["Червоний", "#c3121f"], ["Білий", "#f7f8fa"]];
export const STRIPES: readonly Choice[] = [["Без смуги", null], ["Біла", "#f2f4f8"], ["Чорна", "#08090c"], ["Червона", "#d3121f"], ["Помаранчева", "#ff5a1f"]];
export const ROOFS: readonly Choice[] = [["Заводський", null], ["Чорний", "#08090b"], ["Білий", "#dfe3e9"]];
export const WINGS: readonly Choice[] = [["Заводське", null], ["Без крила", "off"], ["Велике крило", "on"]];
export const LOWS: readonly Choice[] = [["Заводська", null], ["Нижче", "0.025"], ["На асфальті", "0.055"]];
export const GLOWS: readonly Choice[] = [["Колір доріжки", null], ["Синя", "#2f7bff"], ["Фіолетова", "#a53cff"], ["Зелена", "#2fe06a"], ["Червона", "#ff2a35"], ["Біла", "#dfe9ff"]];
/** Частка диска в колесі. Зовнішній розмір шини той самий, як і в житті: більший диск, нижчий профіль. */
export const SIZES: readonly Choice[] = [["Заводський", null], ["R18", "0.73"], ["R19", "0.785"], ["R20", "0.84"], ["R21", "0.89"]];
export const CALIPERS: readonly Choice[] = [["Заводські", null], ["Червоні", "#e0262f"], ["Жовті", "#f2c21a"], ["Сині", "#2468e8"], ["Зелені", "#3fc51d"], ["Помаранчеві", "#ff6a13"], ["Фіолетові", "#8a35e8"], ["Білі", "#f2f4f8"], ["Чорні", "#15171c"]];
export const EXHAUSTS = [["Заводський", null], ["Велика банка", "can"], ["Подвійний", "dual"], ["Титан", "titan"], ["Вбік", "side"], ["Труби вгору", "up"]] as const;
/** Число це густота плівки */
export const TINTS: readonly Choice[] = [["Без тонування", null], ["Легке", "0.4"], ["Темне", "0.7"], ["У нуль", "0.94"], ["Дзеркало", "mirror"], ["Хамелеон", "flip"]];
export const KITS = [["Заводський", null], ["Спорт-пакет", "sport"], ["Широкий кузов", "wide"]] as const;
export const FINISHES = [["Глянець", null], ["Мат", "matte"], ["Перламутр", "pearl"], ["Хамелеон", "flip"], ["Хром", "chrome"]] as const;
export const VINYLS = [["Без вінілу", null], ["Номер 402", "number"], ["Полум'я", "flames"], ["Блискавка", "bolt"], ["Шашки", "checker"], ["Кігті", "claws"]] as const;

const KIT_NAMES: Record<string, readonly [string, string]> = { BMW: ["M-пакет", "M Performance"], Audi: ["S line", "RS-стиль"], "Mercedes-Benz": ["AMG Line", "AMG-стиль"], Volkswagen: ["R-Line", "R-стиль"] };
/** Пакети звуться так, як у самої марки. */
export const kitName = (make: string, i: number) => (i ? KIT_NAMES[make]?.[i - 1] : undefined) ?? KITS[i][0];

/** Порядок цифр у коді. Нові деталі й варіанти додавати лише в кінець, інакше старі посилання зміняться. */
export const PARTS = { paint: PAINTS, rim: RIMS, rimColor: RIM_COLORS, stripe: STRIPES, roof: ROOFS, wing: WINGS, low: LOWS, glow: GLOWS, size: SIZES, caliper: CALIPERS, exhaust: EXHAUSTS, tint: TINTS, kit: KITS, finish: FINISHES, vinyl: VINYLS } as const;
export type Part = keyof typeof PARTS;
const ORDER = Object.keys(PARTS) as Part[];

export const NAME_MAX = 20;
/** Ім'я бачать інші, тож лише літери, цифри, пробіл і кілька знаків. */
export const cleanName = (text: string) => [...text.normalize("NFC").replace(/[^\p{L}\p{N} .'’-]/gu, "").replace(/\s+/g, " ").trimStart()].slice(0, NAME_MAX).join("");

export const plainLook = (slug: string): Look => ({ slug, stage: 0, paint: 2, rim: 0, rimColor: 0, stripe: 0, roof: 0, wing: 0, low: 0, glow: 0, size: 0, caliper: 0, exhaust: 0, tint: 0, kit: 0, finish: 0, vinyl: 0, name: "" });

/** Ім'я латинкою, base64url: посилання коротке й без «%D0%91». */
const packName = (name: string) => btoa(String.fromCharCode(...new TextEncoder().encode(name))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
function unpackName(code: string) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(code.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

/** 2~авто~stage~вигляд~ім'я. Нулі в кінці вигляду зайві. Формат 1 зі старих посилань теж відкривається. */
export const encodeLook = (l: Look) => ["2", l.slug, l.stage, ORDER.map((p) => l[p].toString(36)).join("").replace(/0+$/, "") || "0", ...(l.name.trim() ? [packName(l.name.trim())] : [])].join("~");

/** Код приходить з адреси або від інших гравців, тож перевіряється повністю. */
export function decodeLook(code: unknown, cars?: CatalogCar[]): Look | null {
  if (typeof code !== "string" || code.length > 200) return null;
  const [format, slug, stage, picks, rawName = "", ...rest] = code.split("~");
  if ((format !== "1" && format !== "2") || rest.length || !/^[a-z0-9-]{1,90}$/.test(slug ?? "") || !/^[012]$/.test(stage ?? "") || !/^[0-9a-z]+$/.test(picks ?? "") || picks.length > ORDER.length) return null;
  if (cars && !cars.some((c) => c.slug === slug)) return null;
  const name = format === "1" ? rawName.replaceAll("_", " ") : unpackName(rawName);
  if (name === null || cleanName(name) !== name) return null;
  const look = { ...plainLook(slug), stage: Number(stage) as Stage, name };
  for (const [i, part] of ORDER.entries()) {
    const value = parseInt(picks[i] ?? "0", 36);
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

/** Кольори й посадка для малювання; lane це кольори доріжки, коли свого немає. */
export const poseOf = (look: Look | null | undefined, stage: Stage, electric: boolean, lane: { glow: string; caliper: string }) => ({
  glow: (look && GLOWS[look.glow][1]) ?? lane.glow,
  caliper: (look && CALIPERS[look.caliper][1]) ?? lane.caliper,
  low: (electric ? 0 : stage * 0.022) + (look ? Number(LOWS[look.low][1]) : 0),
});

/** Не заводський вихлоп гучніший: звучить щонайменше як Stage 1, а труби без глушника як Stage 2. */
export const loudness = (look: Look | null | undefined, stage: Stage): Stage => (look?.exhaust ? (Math.max(stage, look.exhaust >= 3 ? 2 : 1) as Stage) : stage);
