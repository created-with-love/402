import type { CatalogCar, Stage } from "@402/core";
import type { Rim } from "./car-models";
import type { Text } from "./i18n";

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

type Choice = readonly [name: Text, value: string | null];

export const PAINTS: readonly Choice[] = [
  [["Графіт", "Graphite"], "#3a414b"], [["Чорний", "Black"], "#101218"], [["Червоний", "Red"], "#8f0514"], [["Нічний синій", "Midnight blue"], "#0a2360"], [["Помаранчевий", "Orange"], "#d94a00"],
  [["Жовтий", "Yellow"], "#e0a800"], [["Отруйний зелений", "Toxic green"], "#3f9e0a"], [["Британський зелений", "British green"], "#06351f"], [["Фіолетовий", "Purple"], "#45107d"], [["Білий", "White"], "#e6eaf0"],
];
/** null лишає заводське */
export const RIMS: readonly (readonly [Text, Rim | null])[] = [
  [["Заводські", "Factory"], null], [["П'ять променів", "Five-spoke"], "star"], [["Подвійні", "Twin-spoke"], "double"], [["Сітка", "Mesh"], "mesh"], [["Десять спиць", "Ten-spoke"], "multi"], [["Ігрек", "Y-spoke"], "y"], [["Турбіна", "Turbine"], "blade"], [["Шість променів", "Six-spoke"], "six"], [["Глибока полиця", "Deep dish"], "deep"], [["Сніжинка", "Snowflake"], "snow"], [["Вихор", "Vortex"], "vortex"], [["Турбофан", "Turbofan"], "fan"], [["Штамповка", "Steelies"], "steel"],
];
export const RIM_COLORS: readonly Choice[] = [[["Заводський", "Factory"], null], [["Золото", "Gold"], "#d8a638"], [["Чорний", "Black"], "#2a2d34"], [["Срібло", "Silver"], "#dfe4ea"], [["Бронза", "Bronze"], "#9a5f2c"], [["Червоний", "Red"], "#c3121f"], [["Білий", "White"], "#f7f8fa"]];
export const STRIPES: readonly Choice[] = [[["Без смуги", "No stripe"], null], [["Біла", "White"], "#f2f4f8"], [["Чорна", "Black"], "#08090c"], [["Червона", "Red"], "#d3121f"], [["Помаранчева", "Orange"], "#ff5a1f"]];
export const ROOFS: readonly Choice[] = [[["Заводський", "Factory"], null], [["Чорний", "Black"], "#08090b"], [["Білий", "White"], "#dfe3e9"]];
export const WINGS: readonly Choice[] = [[["Заводське", "Factory"], null], [["Без крила", "No wing"], "off"], [["Велике крило", "Big wing"], "on"]];
export const LOWS: readonly Choice[] = [[["Заводська", "Factory"], null], [["Нижче", "Lower"], "0.025"], [["На асфальті", "Slammed"], "0.055"]];
export const GLOWS: readonly Choice[] = [[["Колір доріжки", "Lane colour"], null], [["Синя", "Blue"], "#2f7bff"], [["Фіолетова", "Purple"], "#a53cff"], [["Зелена", "Green"], "#2fe06a"], [["Червона", "Red"], "#ff2a35"], [["Біла", "White"], "#dfe9ff"]];
/** Частка диска в колесі. Зовнішній розмір шини той самий, як і в житті: більший диск, нижчий профіль. */
export const SIZES: readonly Choice[] = [[["Заводський", "Factory"], null], [["R18", "R18"], "0.73"], [["R19", "R19"], "0.785"], [["R20", "R20"], "0.84"], [["R21", "R21"], "0.89"]];
export const CALIPERS: readonly Choice[] = [[["Заводські", "Factory"], null], [["Червоні", "Red"], "#e0262f"], [["Жовті", "Yellow"], "#f2c21a"], [["Сині", "Blue"], "#2468e8"], [["Зелені", "Green"], "#3fc51d"], [["Помаранчеві", "Orange"], "#ff6a13"], [["Фіолетові", "Purple"], "#8a35e8"], [["Білі", "White"], "#f2f4f8"], [["Чорні", "Black"], "#15171c"]];
export const EXHAUSTS: readonly (readonly [Text, "can" | "dual" | "titan" | "side" | "up" | null])[] = [[["Заводський", "Factory"], null], [["Велика банка", "Big can"], "can"], [["Подвійний", "Twin"], "dual"], [["Титан", "Titanium"], "titan"], [["Вбік", "Side exit"], "side"], [["Труби вгору", "Stacks"], "up"]];
/** Число це густота плівки */
export const TINTS: readonly Choice[] = [[["Без тонування", "No tint"], null], [["Легке", "Light"], "0.4"], [["Темне", "Dark"], "0.7"], [["У нуль", "Limo black"], "0.94"], [["Дзеркало", "Mirror"], "mirror"], [["Хамелеон", "Chameleon"], "flip"]];
export const KITS: readonly (readonly [Text, "sport" | "wide" | null])[] = [[["Заводський", "Factory"], null], [["Спорт-пакет", "Sport package"], "sport"], [["Широкий кузов", "Widebody"], "wide"]];
export const FINISHES: readonly (readonly [Text, "matte" | "pearl" | "flip" | "chrome" | null])[] = [[["Глянець", "Gloss"], null], [["Мат", "Matte"], "matte"], [["Перламутр", "Pearl"], "pearl"], [["Хамелеон", "Chameleon"], "flip"], [["Хром", "Chrome"], "chrome"]];
export const VINYLS: readonly (readonly [Text, "number" | "flames" | "bolt" | "checker" | "claws" | null])[] = [[["Без вінілу", "No vinyl"], null], [["Номер 402", "Number 402"], "number"], [["Полум'я", "Flames"], "flames"], [["Блискавка", "Lightning"], "bolt"], [["Шашки", "Checkers"], "checker"], [["Кігті", "Claws"], "claws"]];

const KIT_NAMES: Record<string, readonly [Text, Text]> = {
  BMW: [["M-пакет", "M package"], ["M Performance", "M Performance"]],
  Audi: [["S line", "S line"], ["RS-стиль", "RS style"]],
  "Mercedes-Benz": [["AMG Line", "AMG Line"], ["AMG-стиль", "AMG style"]],
  Volkswagen: [["R-Line", "R-Line"], ["R-стиль", "R style"]],
};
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

/** Ключ у localStorage і назва cookie: з cookie сервер одразу малює гараж із моєю машиною */
export const MINE_KEY = "my-car";
const KEY = MINE_KEY;
export function loadMine(cars: CatalogCar[]): Look | null {
  try {
    return decodeLook(localStorage.getItem(KEY), cars);
  } catch {
    return null;
  }
}
export function saveMine(look: Look) {
  document.cookie = `${KEY}=${encodeLook(look)}; path=/; max-age=31536000; samesite=lax`;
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
