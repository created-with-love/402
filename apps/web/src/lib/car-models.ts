import type { CatalogCar, Stage } from "@402/core";
import { carKey } from "./photos";
import silhouettes from "./silhouettes.json";

export type Shape = "sedan" | "coupe" | "fastback" | "wagon" | "hatch" | "suv";
export type Lamp = "round" | "angel" | "hook" | "led" | "matrix" | "lines" | "twin" | "supra" | "triple" | "popup" | "wedge" | "plain" | "hidden";
export type Tail = "block" | "l" | "bar" | "rounds" | "hook";
export type Rim = "mesh" | "star" | "double" | "blade" | "multi" | "y" | "aero";

export interface CarModel {
  shape: Shape;
  /** Метри: довжина, висота, база, передній звис */
  length: number;
  height: number;
  base: number;
  nose: number;
  lamp: Lamp;
  tail: Tail;
  rim: Rim;
  /** 0 м'які лінії, 1 рубані */
  boxy: number;
  doors: 2 | 4;
  wing: boolean;
  /** Решітка на носі: ніздрі BMW, високі ніздрі нових M, єдина рамка Audi */
  grille?: "kidney" | "tall" | "frame";
  /** Розширені арки M і RS */
  wide?: boolean;
  /** Компресор, що стирчить із капота */
  blower?: boolean;
  /** Верхній контур, знятий з бокового фото: 41 точка від заднього бампера, тисячні частки висоти */
  outline?: number[];
}

/** покоління | кузов | довжина висота база звис | фара | ліхтар | диски | рубаність | двері */
const ROWS = `
bmw-2-series-f22 | coupe | 4.43 1.42 2.69 .76 | angel | l | double | .3 | 2
bmw-2-series-g42 | coupe | 4.54 1.39 2.74 .83 | hook | l | y | .5 | 2
bmw-3-series-e30 | sedan | 4.32 1.38 2.57 .76 | round | block | mesh | 1 | 2
bmw-3-series-e36 | sedan | 4.43 1.39 2.70 .75 | twin | block | mesh | .7 | 4
bmw-3-series-e46 | sedan | 4.47 1.415 2.725 .75 | angel | l | star | .35 | 4
bmw-3-series-e90 | sedan | 4.52 1.42 2.76 .76 | angel | l | multi | .35 | 4
bmw-3-series-f30 | sedan | 4.62 1.43 2.81 .78 | angel | l | double | .3 | 4
bmw-3-series-g20 | sedan | 4.71 1.44 2.85 .80 | hook | l | y | .45 | 4
bmw-4-series-f32 | coupe | 4.64 1.37 2.81 .78 | angel | l | double | .3 | 2
bmw-4-series-g22 | coupe | 4.77 1.38 2.85 .84 | hook | l | y | .45 | 2
bmw-5-series-e39 | sedan | 4.78 1.435 2.83 .83 | angel | l | star | .4 | 4
bmw-5-series-e60 | sedan | 4.84 1.47 2.89 .83 | angel | l | multi | .25 | 4
bmw-5-series-f10 | sedan | 4.90 1.46 2.97 .83 | angel | l | double | .3 | 4
bmw-5-series-g30 | sedan | 4.94 1.48 2.975 .86 | hook | l | double | .35 | 4
bmw-5-series-g60 | sedan | 5.06 1.51 2.995 .90 | hook | l | blade | .5 | 4
bmw-m2-f87 | coupe | 4.47 1.41 2.69 .80 | angel | l | double | .3 | 2
bmw-m2-g87 | coupe | 4.58 1.40 2.75 .86 | hook | block | y | .8 | 2
bmw-m3-e30 | sedan | 4.35 1.37 2.565 .80 | round | block | mesh | 1 | 2 | wing
bmw-m3-e36 | coupe | 4.43 1.365 2.70 .77 | twin | block | double | .7 | 2
bmw-m3-e46 | coupe | 4.49 1.37 2.73 .78 | angel | l | double | .35 | 2
bmw-m3-e90 | sedan | 4.58 1.45 2.76 .79 | angel | l | double | .35 | 4
bmw-m3-f80 | sedan | 4.67 1.42 2.81 .80 | angel | l | double | .3 | 4
bmw-m3-g80 | sedan | 4.79 1.43 2.86 .87 | hook | l | y | .55 | 4
bmw-m4-f82 | coupe | 4.67 1.38 2.81 .80 | angel | l | double | .3 | 2
bmw-m4-g82 | coupe | 4.79 1.39 2.86 .87 | hook | l | y | .55 | 2
bmw-m5-e39 | sedan | 4.78 1.43 2.83 .83 | angel | l | double | .4 | 4
bmw-m5-e60 | sedan | 4.86 1.47 2.89 .83 | angel | l | multi | .25 | 4
bmw-m5-f10 | sedan | 4.91 1.46 2.96 .83 | angel | l | double | .3 | 4
bmw-m5-f90 | sedan | 4.97 1.47 2.98 .88 | hook | l | y | .35 | 4
bmw-m5-g90 | sedan | 5.10 1.51 3.00 .92 | hook | l | blade | .55 | 4
bmw-x3-f25 | suv | 4.65 1.66 2.81 .84 | angel | l | star | .3 | 4
bmw-x3-g01 | suv | 4.71 1.68 2.86 .84 | hook | l | double | .4 | 4
bmw-x5-f15 | suv | 4.89 1.76 2.93 .88 | angel | l | double | .35 | 4
bmw-x5-g05 | suv | 4.92 1.745 2.975 .88 | hook | l | y | .45 | 4
audi-a3-8v | sedan | 4.46 1.41 2.64 .86 | led | bar | blade | .5 | 4
audi-a3-8y | sedan | 4.50 1.41 2.64 .88 | matrix | bar | y | .65 | 4
audi-a4-b8 | sedan | 4.70 1.43 2.81 .81 | led | bar | multi | .4 | 4
audi-a4-b9 | sedan | 4.73 1.43 2.82 .85 | matrix | bar | blade | .55 | 4
audi-a5-8t | coupe | 4.63 1.37 2.75 .82 | led | bar | multi | .35 | 2
audi-a5-f5 | coupe | 4.67 1.37 2.765 .86 | matrix | bar | blade | .5 | 2
audi-a6-c7 | sedan | 4.92 1.46 2.91 .92 | led | bar | blade | .45 | 4
audi-a6-c8 | sedan | 4.95 1.46 2.925 .92 | matrix | bar | y | .6 | 4
audi-q5-8r | suv | 4.63 1.65 2.81 .88 | led | bar | multi | .35 | 4
audi-q5-fy | suv | 4.66 1.66 2.82 .88 | matrix | bar | blade | .5 | 4
volkswagen-arteon-3h | fastback | 4.86 1.45 2.84 .90 | lines | bar | blade | .45 | 4
volkswagen-passat-cc-b6 | fastback | 4.80 1.42 2.71 .95 | twin | block | multi | .25 | 4
volkswagen-golf-mk7 | hatch | 4.27 1.44 2.63 .86 | twin | l | star | .55 | 4
tesla-model-3-2019 | fastback | 4.69 1.44 2.875 .84 | wedge | hook | aero | .1 | 4
toyota-gt86-zn6 | coupe | 4.24 1.285 2.57 .84 | wedge | rounds | multi | .25 | 2
toyota-gr86-zn8 | coupe | 4.265 1.31 2.575 .86 | wedge | hook | multi | .25 | 2
toyota-supra-a70 | coupe | 4.62 1.31 2.595 .95 | popup | block | mesh | .8 | 2
toyota-supra-a80 | coupe | 4.515 1.275 2.55 .92 | triple | rounds | star | .05 | 2 | wing
toyota-supra-a90 | coupe | 4.38 1.29 2.47 .93 | supra | hook | double | .1 | 2
toyota-avensis-t25 | sedan | 4.65 1.48 2.70 .95 | plain | block | star | .3 | 4
toyota-avensis-t27 | sedan | 4.70 1.48 2.70 .98 | plain | l | multi | .4 | 4
chrysler-200-uf | fastback | 4.885 1.49 2.74 .98 | wedge | bar | star | .15 | 4
`;

/** Кому позичити контур, якщо рівного бокового фото саме цього покоління немає. */
const OUTLINE: Record<string, keyof typeof silhouettes> = {
  "bmw-2-series-f22": "bmw-m2-f87",
  "bmw-2-series-g42": "bmw-m2-f87",
  "bmw-m2-g87": "bmw-m2-f87",
  "bmw-3-series-e30": "bmw-m3-e30",
  "bmw-3-series-e46": "bmw-5-series-e39",
  "bmw-3-series-f30": "bmw-m3-f80",
  "bmw-4-series-f32": "bmw-m2-f87",
  "bmw-m4-f82": "bmw-m2-f87",
  "bmw-m3-g80": "bmw-m3-f80",
  "bmw-3-series-g20": "bmw-m3-f80",
  "bmw-m5-f10": "bmw-5-series-f10",
  "bmw-5-series-g30": "bmw-m5-f90",
  "bmw-5-series-g60": "bmw-m5-f90",
  "bmw-m5-g90": "bmw-m5-f90",
  "audi-a3-8v": "audi-a6-c8",
  "audi-a3-8y": "audi-a6-c8",
  "audi-a4-b8": "audi-a6-c8",
  "audi-a4-b9": "audi-a6-c8",
  "audi-a6-c7": "audi-a6-c8",
  "bmw-x3-f25": "bmw-x3-g01",
  "bmw-x5-f15": "bmw-x5-g05",
  "toyota-gr86-zn8": "toyota-gt86-zn6",
  "toyota-avensis-t25": "bmw-3-series-e90",
  "toyota-avensis-t27": "bmw-5-series-e60",
};

/** Ламана за кількома точками [частка довжини, тисячні висоти] у 41 точку контуру. */
const outline = (points: [number, number][]) =>
  Array.from({ length: 41 }, (_, i) => {
    const at = i / 40;
    const k = Math.max(1, points.findIndex(([x]) => x >= at));
    const [[x0, y0], [x1, y1]] = [points[k - 1], points[k]];
    return y0 + ((y1 - y0) * (at - x0)) / (x1 - x0);
  });

/** Чистого бокового фото немає, тож контур намальовано за загальним виглядом. */
const A5 = outline([[0, 560], [0.02, 735], [0.05, 765], [0.14, 782], [0.32, 955], [0.45, 1000], [0.54, 985], [0.71, 745], [0.9, 665], [0.97, 590], [1, 440]]);
const G22 = outline([[0, 580], [0.025, 770], [0.06, 792], [0.15, 800], [0.32, 960], [0.45, 1000], [0.55, 980], [0.71, 760], [0.9, 690], [0.975, 625], [1, 480]]);
const Q5 = outline([[0, 500], [0.02, 690], [0.05, 820], [0.1, 930], [0.16, 965], [0.35, 1000], [0.5, 985], [0.6, 930], [0.73, 705], [0.9, 640], [0.97, 570], [1, 430]]);
const SKETCHED: Record<string, number[]> = {
  "audi-a5-8t": A5,
  "audi-a5-f5": A5,
  "bmw-4-series-g22": G22,
  "bmw-m4-g82": G22,
  "audi-q5-8r": Q5,
  "audi-q5-fy": Q5,
  "toyota-supra-a70": outline([[0, 600], [0.02, 745], [0.06, 768], [0.3, 965], [0.42, 1000], [0.5, 985], [0.63, 740], [0.85, 640], [0.97, 540], [1, 470]]),
  // Задній край кришки піднятий «качиним хвостом»
  "toyota-supra-a90": outline([[0, 560], [0.02, 770], [0.05, 805], [0.1, 790], [0.3, 955], [0.42, 1000], [0.5, 985], [0.64, 745], [0.8, 700], [0.92, 620], [0.98, 520], [1, 420]]),
};

const grille = (key: string): CarModel["grille"] =>
  /^audi/.test(key) ? "frame" : /g22|g8[0-7]/.test(key) ? "tall" : /^bmw/.test(key) ? "kidney" : undefined;

const MODELS = new Map<string, CarModel>(
  ROWS.trim().split("\n").map((row) => {
    const [key, shape, size, lamp, tail, rim, boxy, doors, wing] = row.split("|").map((c) => c.trim());
    const [length, height, base, nose] = size.split(" ").map(Number);
    return [key, { shape, length, height, base, nose, lamp, tail, rim, boxy: Number(boxy), doors: Number(doors), wing: wing === "wing", grille: grille(key), wide: /^bmw-m\d/.test(key), outline: SKETCHED[key] ?? silhouettes[OUTLINE[key] ?? (key as keyof typeof silhouettes)] } as CarModel];
  }),
);

/** Нове авто без свого рядка їде в кузові звичайного седана. */
const PLAIN: CarModel = { shape: "sedan", length: 4.7, height: 1.45, base: 2.8, nose: 0.88, lamp: "plain", tail: "block", rim: "star", boxy: 0.3, doors: 4, wing: false };

/** Stage 2 стоїть на інших дисках. */
const SPORT_RIM: Record<Rim, Rim> = { mesh: "star", star: "y", double: "mesh", blade: "mesh", multi: "y", y: "mesh", aero: "blade" };
const variants = new Map<string, CarModel>();

export function modelOf(car: CatalogCar, stage: Stage = 0): CarModel {
  const key = carKey(car);
  const base = MODELS.get(key) ?? PLAIN;
  const avant = /Avant/.test(car.name);
  const rs = /^RS/i.test(car.name);
  const sport = stage === 2 && car.engine.fuel !== "electric";
  if (!avant && !rs && !sport) return base;
  const id = `${key} ${avant} ${rs} ${sport}`;
  let model = variants.get(id);
  if (!model) {
    model = { ...base, wide: base.wide || rs, rim: sport ? SPORT_RIM[base.rim] : base.rim };
    if (avant) model = { ...model, shape: "wagon", outline: silhouettes["audi-avant"], height: model.height + 0.02 };
    variants.set(id, model);
  }
  return model;
}

/** Авто гостей біля фінішу. У каталозі їх немає. */
export const MUSCLE: CarModel = {
  shape: "coupe", length: 5.28, height: 1.35, base: 2.97, nose: 0.95, lamp: "hidden", tail: "bar", rim: "star", boxy: 1, doors: 2, wing: false, blower: true,
  outline: outline([[0, 600], [0.03, 715], [0.16, 745], [0.4, 975], [0.47, 1000], [0.54, 985], [0.66, 735], [0.9, 685], [0.97, 655], [1, 560]]),
};
export const SKYLINE: CarModel = {
  shape: "coupe", length: 4.545, height: 1.34, base: 2.615, nose: 0.83, lamp: "plain", tail: "rounds", rim: "star", boxy: 0.8, doors: 2, wing: true, wide: true,
  outline: outline([[0, 600], [0.03, 745], [0.15, 765], [0.31, 975], [0.42, 1000], [0.53, 970], [0.69, 715], [0.92, 610], [0.98, 560], [1, 480]]),
};

/** Фарби: графіт, чорний сапфір, маздівський червоний, нічний синій. */
const PAINTS = ["#3a414b", "#101218", "#73030f", "#081736"];
const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Колір сталий для авто, але двоє на старті ніколи не однакові. */
export function paints(cars: CatalogCar[]) {
  const mine = hash(cars[0].slug) % PAINTS.length;
  const rival = hash(cars[1].slug) % PAINTS.length;
  return [PAINTS[mine], PAINTS[rival === mine ? (rival + 1) % PAINTS.length : rival]];
}
