import type { CatalogCar, Stage } from "@402/core";
import { isLong } from "./car";
import { carKey } from "./photos";
import { EXHAUSTS, FINISHES, KITS, type Look, PAINTS as CUSTOM, PARTS, RIM_COLORS, RIMS, ROOFS, SIZES, STRIPES, TINTS, VINYLS, WINGS } from "./look";
import silhouettes from "./silhouettes.json";

export type Shape = "sedan" | "coupe" | "fastback" | "wagon" | "hatch" | "suv";
export type Lamp = "round" | "angel" | "hook" | "led" | "matrix" | "lines" | "twin" | "supra" | "triple" | "popup" | "wedge" | "plain" | "oval" | "hidden" | "eye";
export type Tail = "block" | "l" | "bar" | "rounds" | "hook" | "drop";
export type Rim = "mesh" | "star" | "double" | "blade" | "multi" | "y" | "aero" | "six" | "deep" | "snow" | "vortex" | "fan" | "steel";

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
  /** Дах іншого кольору: тканина родстера, білий у MINI */
  roof?: string;
  /** Своя машина: колір дисків і смуга вздовж боку */
  rimColor?: string;
  stripe?: string;
  /** Частка диска в колесі, типово 0.8 */
  rimSize?: number;
  /** Без вихлопу */
  electric?: boolean;
  exhaust?: (typeof EXHAUSTS)[number][1];
  tint?: string | null;
  kit?: (typeof KITS)[number][1];
  /** Кольорові риски пакета на крилі */
  badge?: readonly string[];
  finish?: (typeof FINISHES)[number][1];
  vinyl?: (typeof VINYLS)[number][1];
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
bmw-7-series-e23 | sedan | 4.86 1.43 2.795 .84 | round | block | mesh | .9 | 4
bmw-7-series-e32 | sedan | 4.91 1.41 2.833 .84 | round | l | mesh | .7 | 4
bmw-7-series-e38 | sedan | 4.985 1.435 2.93 .84 | twin | l | star | .5 | 4
bmw-7-series-e65 | sedan | 5.04 1.49 2.99 .87 | angel | l | multi | .25 | 4
bmw-7-series-f01 | sedan | 5.07 1.48 3.07 .86 | angel | l | double | .3 | 4
bmw-7-series-g11 | sedan | 5.10 1.475 3.07 .88 | hook | l | multi | .4 | 4
bmw-7-series-g70 | sedan | 5.39 1.545 3.215 .93 | hook | l | blade | .7 | 4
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
mazda-mx-5-na | coupe | 3.97 1.23 2.265 .78 | popup | l | star | .2 | 2
mazda-mx-5-nb | coupe | 3.975 1.225 2.265 .79 | eye | l | star | .1 | 2
mazda-mx-5-nc | coupe | 4.02 1.245 2.33 .80 | plain | l | double | .1 | 2
mazda-mx-5-nd | coupe | 3.915 1.23 2.31 .75 | wedge | rounds | y | .2 | 2
mazda-rx-7-fd | coupe | 4.285 1.23 2.425 .95 | popup | rounds | star | 0 | 2 | wing
mini-cooper-r53 | hatch | 3.655 1.415 2.465 .62 | eye | block | star | .6 | 2
mini-cooper-r56 | hatch | 3.71 1.41 2.465 .66 | eye | block | double | .6 | 2
mini-cooper-f56 | hatch | 3.85 1.415 2.495 .75 | eye | block | y | .55 | 2
volkswagen-golf-mk1 | hatch | 3.815 1.395 2.40 .80 | eye | block | multi | 1 | 2
volkswagen-golf-mk2 | hatch | 3.985 1.405 2.475 .80 | eye | block | mesh | .8 | 2
volkswagen-golf-mk4 | hatch | 4.15 1.44 2.51 .86 | plain | block | star | .5 | 2
volkswagen-golf-mk5 | hatch | 4.205 1.465 2.58 .88 | twin | rounds | star | .4 | 4
volkswagen-golf-mk8 | hatch | 4.285 1.455 2.63 .88 | wedge | l | blade | .55 | 4
honda-civic-ek9 | hatch | 4.18 1.36 2.62 .80 | plain | block | multi | .5 | 2 | wing
honda-civic-fk8 | hatch | 4.555 1.435 2.70 .90 | wedge | hook | y | .6 | 4 | wing
honda-civic-fl5 | fastback | 4.595 1.40 2.735 .92 | wedge | bar | multi | .4 | 4 | wing
honda-s2000-ap1 | coupe | 4.135 1.285 2.40 .80 | wedge | rounds | star | .3 | 2
nissan-skyline-r34 | coupe | 4.60 1.36 2.665 .86 | plain | rounds | y | .9 | 2 | wing
nissan-gt-r-r35 | coupe | 4.65 1.37 2.78 .88 | wedge | rounds | y | .6 | 2 | wing
nissan-350z-z33 | coupe | 4.31 1.315 2.65 .80 | wedge | l | star | .2 | 2
nissan-silvia-s15 | coupe | 4.445 1.285 2.525 .92 | wedge | l | multi | .4 | 2 | wing
subaru-impreza-gd | sedan | 4.415 1.43 2.54 .93 | plain | block | multi | .4 | 4 | wing
subaru-wrx-sti-va | sedan | 4.595 1.475 2.65 .93 | wedge | hook | y | .5 | 4 | wing
mitsubishi-lancer-evo-ix | sedan | 4.49 1.45 2.625 .90 | plain | rounds | multi | .8 | 4 | wing
mitsubishi-lancer-evo-x | sedan | 4.505 1.48 2.65 .92 | wedge | l | y | .6 | 4 | wing
ford-mustang-s550 | coupe | 4.785 1.38 2.72 .85 | lines | bar | star | .5 | 2
ford-focus-mk3 | hatch | 4.39 1.47 2.65 .90 | wedge | l | multi | .4 | 4 | wing
ford-fiesta-mk7 | hatch | 3.975 1.455 2.49 .83 | wedge | l | star | .3 | 2
chevrolet-camaro-gen6 | coupe | 4.785 1.35 2.81 .88 | hook | l | star | .9 | 2
chevrolet-corvette-c8 | coupe | 4.63 1.235 2.725 1.05 | wedge | l | star | .6 | 2 | wing
ford-mustang-s197 | coupe | 4.78 1.40 2.72 .86 | plain | block | star | .8 | 2
chevrolet-camaro-gen5 | coupe | 4.84 1.377 2.852 .92 | round | block | star | .9 | 2
chevrolet-corvette-c6 | coupe | 4.435 1.246 2.686 .86 | wedge | rounds | star | .1 | 2
chevrolet-corvette-c7 | coupe | 4.493 1.239 2.71 .88 | hook | l | y | .6 | 2
dodge-charger-ld | sedan | 5.04 1.48 3.052 .92 | hook | bar | star | .6 | 4
dodge-viper-vx | coupe | 4.463 1.246 2.51 .85 | wedge | hook | y | .2 | 2
jeep-grand-cherokee-wk2 | suv | 4.85 1.75 2.915 .87 | led | bar | star | .7 | 4
dodge-challenger-lc | coupe | 5.02 1.45 2.95 .95 | eye | bar | star | .9 | 2
porsche-911-997 | coupe | 4.435 1.30 2.35 .95 | eye | l | double | 0 | 2
porsche-911-991 | coupe | 4.49 1.295 2.45 .98 | eye | bar | double | 0 | 2
porsche-911-992 | coupe | 4.52 1.30 2.45 1.0 | eye | bar | y | 0 | 2
porsche-cayman-718 | coupe | 4.38 1.295 2.475 .90 | eye | bar | star | .1 | 2
porsche-taycan-j1 | fastback | 4.965 1.38 2.90 .98 | eye | bar | aero | .1 | 4
mercedes-benz-c-class-w204 | sedan | 4.73 1.435 2.765 .84 | led | block | double | .6 | 4
mercedes-benz-c-class-w205 | sedan | 4.755 1.425 2.84 .85 | wedge | l | y | .2 | 4
mercedes-benz-e-class-w124 | sedan | 4.755 1.41 2.80 .85 | plain | block | star | .9 | 4
mercedes-benz-e-class-w213 | sedan | 4.99 1.46 2.94 .88 | wedge | l | y | .2 | 4
mercedes-benz-a-class-w177 | hatch | 4.445 1.41 2.73 .90 | wedge | l | y | .3 | 4
alfa-romeo-giulia-952 | sedan | 4.64 1.425 2.82 .78 | wedge | l | multi | .2 | 4
renault-megane-mk3 | coupe | 4.30 1.435 2.64 .88 | wedge | hook | star | .2 | 2
peugeot-205-gti | hatch | 3.705 1.355 2.42 .72 | plain | block | star | .8 | 2
skoda-octavia-mk3 | sedan | 4.66 1.46 2.685 .88 | led | l | star | .7 | 4
hyundai-i30-n-pd | hatch | 4.335 1.445 2.65 .90 | wedge | l | star | .4 | 4
kia-stinger-ck | fastback | 4.83 1.40 2.905 .84 | led | bar | y | .3 | 4
toyota-gr-yaris-xp21 | hatch | 3.995 1.455 2.56 .84 | wedge | l | multi | .4 | 2
toyota-corolla-ae86 | coupe | 4.18 1.335 2.40 .83 | popup | block | star | 1 | 2
toyota-camry-xv70 | sedan | 4.885 1.445 2.825 .97 | wedge | l | double | .4 | 4
daewoo-lanos-t100 | sedan | 4.235 1.43 2.52 .83 | oval | drop | multi | 0 | 4
tesla-model-y-2020 | suv | 4.75 1.625 2.89 .87 | wedge | hook | aero | .1 | 4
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
  "bmw-7-series-e23": "bmw-3-series-e36",
  "bmw-7-series-e32": "bmw-5-series-e39",
  "bmw-7-series-e38": "bmw-5-series-e39",
  "bmw-7-series-e65": "bmw-5-series-e60",
  "bmw-7-series-f01": "bmw-5-series-f10",
  "bmw-7-series-g70": "bmw-7-series-g11",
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
  // нові
  "mazda-mx-5-na": "mazda-mx-5-nb",
  "porsche-911-997": "porsche-911-991",
  "porsche-911-992": "porsche-911-991",
  "porsche-cayman-718": "porsche-911-991",
  "volkswagen-golf-mk4": "volkswagen-golf-mk7",
  "volkswagen-golf-mk5": "volkswagen-golf-mk7",
  "honda-civic-fk8": "volkswagen-golf-mk8",
  "mercedes-benz-a-class-w177": "volkswagen-golf-mk8",
  "hyundai-i30-n-pd": "volkswagen-golf-mk8",
  "ford-focus-mk3": "volkswagen-golf-mk8",
  "honda-civic-fl5": "volkswagen-arteon-3h",
  "kia-stinger-ck": "volkswagen-arteon-3h",
  "mitsubishi-lancer-evo-ix": "bmw-3-series-e90",
  "mitsubishi-lancer-evo-x": "subaru-wrx-sti-va",
  "mercedes-benz-e-class-w124": "bmw-3-series-e36",
  "mercedes-benz-c-class-w204": "mercedes-benz-c-class-w205",
  "alfa-romeo-giulia-952": "mercedes-benz-c-class-w205",
  "toyota-camry-xv70": "mercedes-benz-e-class-w213",
  "peugeot-205-gti": "volkswagen-golf-mk2",
  "mini-cooper-r56": "mini-cooper-r53",
  "mini-cooper-f56": "mini-cooper-r53",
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
  // нові
  "mazda-mx-5-nd": outline([[0, 520], [0.02, 680], [0.05, 715], [0.2, 735], [0.24, 770], [0.3, 905], [0.38, 985], [0.45, 1000], [0.52, 970], [0.64, 745], [0.85, 660], [0.96, 570], [1, 450]]),
  "honda-s2000-ap1": outline([[0, 560], [0.02, 735], [0.05, 755], [0.17, 760], [0.21, 800], [0.27, 920], [0.35, 990], [0.42, 1000], [0.48, 970], [0.6, 750], [0.85, 660], [0.96, 560], [1, 440]]),
  "honda-civic-ek9": outline([[0, 480], [0.02, 640], [0.05, 760], [0.13, 930], [0.2, 975], [0.35, 1000], [0.5, 975], [0.68, 740], [0.85, 680], [0.96, 580], [1, 430]]),
  "toyota-gr-yaris-xp21": outline([[0, 480], [0.02, 660], [0.05, 800], [0.1, 920], [0.17, 950], [0.35, 1000], [0.48, 985], [0.6, 915], [0.74, 730], [0.9, 650], [0.97, 560], [1, 420]]),
  "ford-fiesta-mk7": outline([[0, 480], [0.02, 660], [0.05, 800], [0.1, 920], [0.17, 950], [0.35, 1000], [0.48, 985], [0.6, 915], [0.74, 730], [0.9, 650], [0.97, 560], [1, 420]]),
  "nissan-skyline-r34": outline([[0, 560], [0.02, 740], [0.05, 765], [0.2, 780], [0.33, 960], [0.42, 1000], [0.52, 980], [0.66, 765], [0.9, 690], [0.98, 610], [1, 470]]),
  "nissan-gt-r-r35": outline([[0, 600], [0.02, 790], [0.05, 805], [0.12, 800], [0.3, 950], [0.42, 1000], [0.52, 970], [0.66, 760], [0.85, 690], [0.96, 590], [1, 430]]),
  "nissan-silvia-s15": outline([[0, 560], [0.02, 735], [0.05, 755], [0.2, 770], [0.34, 960], [0.42, 1000], [0.5, 985], [0.63, 745], [0.85, 660], [0.96, 560], [1, 440]]),
  "ford-mustang-s550": outline([[0, 590], [0.02, 765], [0.05, 785], [0.12, 790], [0.32, 950], [0.44, 1000], [0.53, 975], [0.67, 765], [0.9, 690], [0.98, 600], [1, 450]]),
  // Краплеподібний Lanos: низький ніс, висока округла корма, дах однією дугою
  "daewoo-lanos-t100": outline([[0, 500], [0.015, 640], [0.04, 705], [0.09, 735], [0.15, 752], [0.21, 810], [0.29, 925], [0.37, 985], [0.45, 1000], [0.53, 975], [0.6, 900], [0.68, 775], [0.74, 705], [0.84, 655], [0.92, 590], [0.97, 510], [1, 380]]),
  "ford-mustang-s197": outline([[0, 600], [0.02, 755], [0.05, 785], [0.15, 790], [0.31, 955], [0.42, 1000], [0.51, 975], [0.64, 760], [0.9, 715], [0.98, 660], [1, 520]]),
  "chevrolet-camaro-gen5": outline([[0, 600], [0.02, 770], [0.05, 800], [0.15, 800], [0.31, 965], [0.42, 1000], [0.51, 980], [0.65, 775], [0.9, 715], [0.98, 650], [1, 500]]),
  "chevrolet-corvette-c6": outline([[0, 640], [0.02, 790], [0.06, 810], [0.16, 865], [0.31, 980], [0.39, 1000], [0.46, 975], [0.59, 760], [0.75, 715], [0.9, 600], [0.97, 490], [1, 390]]),
  "chevrolet-corvette-c7": outline([[0, 650], [0.02, 800], [0.06, 815], [0.16, 875], [0.31, 980], [0.39, 1000], [0.46, 970], [0.59, 765], [0.75, 725], [0.9, 615], [0.97, 500], [1, 390]]),
  "dodge-viper-vx": outline([[0, 620], [0.02, 775], [0.05, 800], [0.14, 820], [0.25, 960], [0.33, 1000], [0.4, 970], [0.52, 765], [0.7, 735], [0.88, 625], [0.97, 490], [1, 380]]),
  "dodge-charger-ld": outline([[0, 580], [0.02, 745], [0.05, 775], [0.13, 790], [0.28, 950], [0.4, 1000], [0.53, 980], [0.7, 755], [0.9, 690], [0.98, 620], [1, 470]]),
  "jeep-grand-cherokee-wk2": outline([[0, 480], [0.02, 680], [0.05, 830], [0.09, 950], [0.15, 980], [0.35, 1000], [0.52, 980], [0.6, 920], [0.71, 715], [0.9, 675], [0.98, 610], [1, 450]]),
  "tesla-model-y-2020": outline([[0, 520], [0.02, 700], [0.06, 760], [0.15, 880], [0.3, 975], [0.45, 1000], [0.55, 975], [0.75, 720], [0.9, 630], [0.97, 540], [1, 400]]),
};

const grille = (key: string): CarModel["grille"] =>
  /^audi/.test(key) ? "frame" : /g22|g70|g8[0-7]/.test(key) ? "tall" : /^bmw/.test(key) ? "kidney" : undefined;

const roof = (key: string) => (/^(mazda-mx-5|honda-s2000)/.test(key) ? "#08090b" : /^mini/.test(key) ? "#b9bec6" : undefined);

const MODELS = new Map<string, CarModel>(
  ROWS.trim().split("\n").map((row) => {
    const [key, shape, size, lamp, tail, rim, boxy, doors, wing] = row.split("|").map((c) => c.trim());
    const [length, height, base, nose] = size.split(" ").map(Number);
    return [key, { shape, length, height, base, nose, lamp, tail, rim, boxy: Number(boxy), doors: Number(doors), wing: wing === "wing", grille: grille(key), roof: roof(key), wide: /^bmw-m\d|evo|impreza|wrx|gt-r|r34|focus|fk8|gr-yaris|viper|corvette-c[67]/.test(key), outline: SKETCHED[key] ?? silhouettes[OUTLINE[key] ?? (key as keyof typeof silhouettes)] } as CarModel];
  }),
);

/** Нове авто без свого рядка їде в кузові звичайного седана. */
const PLAIN: CarModel = { shape: "sedan", length: 4.7, height: 1.45, base: 2.8, nose: 0.88, lamp: "plain", tail: "block", rim: "star", boxy: 0.3, doors: 4, wing: false };

/** Stage 2 стоїть на інших дисках. */
const SPORT_RIM: Record<Rim, Rim> = { mesh: "star", star: "y", double: "mesh", blade: "mesh", multi: "y", y: "mesh", aero: "blade", six: "six", deep: "deep", snow: "snow", vortex: "vortex", fan: "fan", steel: "steel" };

const BADGES: Record<string, readonly string[]> = { BMW: ["#6cb4ee", "#1c3f94", "#e7222e"], Audi: ["#e7222e", "#d9dde4"], "Mercedes-Benz": ["#d9dde4", "#15171c", "#d9dde4"], Volkswagen: ["#2f8bff", "#d9dde4"] };
const variants = new Map<string, CarModel>();
const custom = new Map<string, CarModel>();

export function modelOf(car: CatalogCar, stage: Stage = 0, look?: Look | null): CarModel {
  const base = factoryModel(car, stage);
  if (!look) return base;
  const id = `${carKey(car)} ${/Avant/.test(car.name)} ${/^RS/i.test(car.name)} ${car.engine.fuel === "electric"} ${stage} ${(Object.keys(PARTS) as (keyof typeof PARTS)[]).map((p) => look[p])}`;
  let model = custom.get(id);
  if (!model) {
    model = {
      ...base,
      rim: RIMS[look.rim][1] ?? base.rim,
      rimColor: RIM_COLORS[look.rimColor][1] ?? undefined,
      stripe: STRIPES[look.stripe][1] ?? undefined,
      roof: ROOFS[look.roof][1] ?? base.roof,
      wing: look.wing ? WINGS[look.wing][1] === "on" : base.wing,
      wide: base.wide || KITS[look.kit][1] === "wide",
      kit: KITS[look.kit][1],
      badge: look.kit ? BADGES[car.make] : undefined,
      rimSize: Number(SIZES[look.size][1]) || undefined,
      exhaust: EXHAUSTS[look.exhaust][1],
      tint: TINTS[look.tint][1],
      finish: FINISHES[look.finish][1],
      vinyl: VINYLS[look.vinyl][1],
    };
    if (custom.size > 200) custom.clear();
    custom.set(id, model);
  }
  return model;
}

/** На скільки метрів довша база в довгих версій */
const LONG = 0.14;
/** Де вставка: задні двері, метри від заднього бампера */
const REAR_DOOR = 2.1;

/** Довшими стають лише задні двері: капот, багажник і нахил скла ті самі. */
function lengthen(m: CarModel): CarModel {
  const length = m.length + LONG;
  const outline = m.outline?.map((_, i, short) => {
    const x = (i / 40) * length;
    const at = ((x < REAR_DOOR ? x : Math.max(REAR_DOOR, x - LONG)) / m.length) * 40;
    const k = Math.min(39, Math.floor(at));
    return short[k] + (short[k + 1] - short[k]) * (at - k);
  });
  return { ...m, length, base: m.base + LONG, outline };
}

function factoryModel(car: CatalogCar, stage: Stage): CarModel {
  const key = carKey(car);
  const base = MODELS.get(key) ?? PLAIN;
  const avant = /Avant/.test(car.name);
  const rs = /^RS/i.test(car.name);
  const long = isLong(car);
  const electric = car.engine.fuel === "electric";
  const sport = stage === 2 && !electric;
  if (!avant && !rs && !sport && !electric && !long) return base;
  const id = `${key} ${avant} ${rs} ${sport} ${electric} ${long}`;
  let model = variants.get(id);
  if (!model) {
    model = { ...base, electric, wide: base.wide || rs, rim: sport ? SPORT_RIM[base.rim] : base.rim };
    if (avant) model = { ...model, shape: "wagon", outline: silhouettes["audi-avant"], height: model.height + 0.02 };
    if (long) model = lengthen(model);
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
export function paints(cars: CatalogCar[], looks: readonly (Look | null | undefined)[] = []) {
  const mine = hash(cars[0].slug) % PAINTS.length;
  const rival = hash(cars[1].slug) % PAINTS.length;
  return [PAINTS[mine], PAINTS[rival === mine ? (rival + 1) % PAINTS.length : rival]].map((paint, i) => (looks[i] ? CUSTOM[looks[i].paint][1]! : paint));
}
