import { describeCar, type Powertrain, type Segment } from './record-cars';

/**
 * Реальні результати серійних і тюнінгованих авто світу. Лише цифри, знайдені в джерелах:
 * якщо для показника набралося менше 50 авто, список коротший, а не вигаданий.
 */
export type { Powertrain, Segment };
export type Metric = '0-100' | '100-200' | '0-200' | '402';
export type RecordClass = 'stock' | 'tuned';
/**
 * measured: незалежний вимір; derived: різниця 0-200 і 0-100 з одного джерела;
 * claimed: заявив виробник або тюнер; unverified: джерело не підтверджує походження цифри
 */
export type Basis = 'measured' | 'derived' | 'claimed' | 'unverified';

export interface RecordEntry {
  metric: Metric;
  class: RecordClass;
  car: string;
  timeS: number;
  trapKmh: number | null;
  basis: Basis;
  sourceName: string;
  sourceUrl: string;
  powertrain: Powertrain;
  segment: Segment;
  /** Ключ фото базової моделі; null, якщо модель невідома */
  photo: string | null;
  /** Список доробок, якщо його наводить джерело */
  spec: string | null;
  /** Чим вимір відрізняється від показника, напр. 0-60 миль/год */
  note: string | null;
}

type Row = Omit<RecordEntry, 'powertrain' | 'segment' | 'photo' | 'spec' | 'note'> & { note?: string };

const SOURCES = {
  wiki: ['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_fastest_production_cars_by_acceleration'],
  sport: ['sport auto, 2019', 'https://www.auto-motor-und-sport.de/test/topliste-0-200-km-h-sport-auto-50-raketenstarts-auf-200-km-h/'],
  guru: ['Automobil-Guru', 'https://automobil-guru.de/auto-rekorde/schnellstes-auto-0-200-km-h/'],
  whichcar: ['WhichCar', 'https://www.whichcar.com.au/features/worlds-10-fastest-accelerating-cars-quickest'],
  f80: ['Wikipedia: Ferrari F80', 'https://en.wikipedia.org/wiki/Ferrari_F80'],
  w1: ['Wikipedia: McLaren W1', 'https://en.wikipedia.org/wiki/McLaren_W1'],
  brabusR: ['Brabus', 'https://www.brabus.com/en-int/cars/supercars/brabus-900-rocket-r.html'],
  brabus900: ['Mercedes Blog', 'https://mercedesblog.com/brabus-rocket-900-based-on-the-mercedes-amg-gt-63-s-4matic-is-a-track-beast/'],
  brabusE: ['Wikipedia: Brabus E V12', 'https://en.wikipedia.org/wiki/Brabus_E_V12'],
  tr850: ['WhichCar: Manhart TR 850', 'https://www.whichcar.com.au/news/manhart-tr-850-porsche-911-turbo-s'],
  mh8: ['Carscoops: Manhart MH8 800', 'https://www.carscoops.com/2020/05/new-manhart-mh8-800-claimed-to-be-the-fastest-bmw-m8-competition-in-the-world/'],
  rs6a: ['Audizine', 'https://www.audizine.com/forum/showthread.php/984049-World-Record!-First-C8-RS6-7-to-hit-62-124mph-in-under-4-seconds-(VIDEO)'],
  rs6b: ['QST', 'https://www.qstuning.com/blogs/news/new-rs6-c8-100-200km-h-record'],
  rs6c: ['QST Stage 2+', 'https://www.qstuning.com/products/qst-stage-2-plus-rs6-7-c8-package'],
  gtr: ['HotCars', 'https://www.hotcars.com/this-nissan-gt-r-just-broke-its-own-record-for-the-worlds-quickest-r35/'],
  ets: ['GTspirit', 'https://gtspirit.com/2021/11/08/new-gt-r-world-record-meet-the-quickest-r35-gt-r-in-the-world/'],
  omega: ['Art of Gears', 'https://artofgears.com/2015/07/04/ams-alpha-omega-gt-r-runs-7-485s-breaks-r35-14-mile-record/'],
  r8: ['autoevolution', 'https://www.autoevolution.com/news/underground-racing-twin-turbo-audi-r8-sets-new-quarter-mile-record-250352.html'],
  r8in: ['Autocar India', 'https://www.autocarindia.com/motor-sports-news/india8217s-fastest-car-audi-r8-v10-breaks-quarter-mile-national-record-435164'],
  huracan: ['CarBuzz', 'https://carbuzz.com/news/say-hello-to-the-first-lamborghini-huracan-in-the-sixes/'],
  huracanU: ['CarVibz', 'https://www.carvibz.com/drag-races/twin-turbo-lamborghini-huracan-on-anti-wheelie-wiggles-its-way-to-202-mph-1-4-mile-record/'],
  supra: ['autoevolution', 'https://www.autoevolution.com/news/world-s-fastest-toyota-supra-a90-runs-7s-1-4-mile-is-a-hypercar-killer-241726.html'],
  m034a: ['034Motorsport', 'https://www.034motorsport.com/blog/034motorsport-tuned-b9-audi-s5-sportback-runs-9-89-at-142-15mph-in-the-1-4/'],
  m034b: ['034Motorsport', 'https://www.034motorsport.com/blog/b9-audi-sq5-drag-racing-world-record-powered-by-034motorsport-dynamic-tuning-first-audi-suv-in-the-9s-9-995-135mph/'],
  m034c: ['034Motorsport', 'https://www.034motorsport.com/blog/b8-audi-s4-1-4-mile-record/'],
  carwow: ['Carwow, 2025', 'https://www.carwow.co.uk/editorial/youtube-and-videos/drag-races/fastest-tuned-cars'],
  acr: ['HotCars', 'https://www.hotcars.com/twin-turbo-dodge-viper-acr-extreme/'],
  golfRs3: ['HotCars', 'https://www.hotcars.com/watch-900hp-vw-golf-r-lay-down-sub-9-quarter-mile-street-tires/'],
  ecotune: ['Ecotune', 'https://www.ecotune.uk/ecotune-breaks-stock-turbo-golf-r-world-record/'],
  rs3: ['Motor1', 'https://www.motor1.com/news/532295/tuned-audi-rs3-autobahn-run/'],
  rs3r: ['Auto Zeitung', 'https://www.autozeitung.de/audi-rs-3-von-mtm-tuning-203930.html'],
  hgp6: ['Auto Zeitung', 'https://www.autozeitung.de/audi-rs-6-tuning-hgp-201762.html'],
  rocket: ['Wikipedia: Brabus Rocket', 'https://en.wikipedia.org/wiki/Brabus_Rocket'],
  alpha: ['0-60specs (Road & Track)', 'https://www.0-60specs.com/nissan/gt-r-0-60-times'],
} as const;
type Source = keyof typeof SOURCES;

/** авто | час | швидкість на фініші | [джерело] [основа] */
const STOCK_402 = `
Rimac Nevera R | 7.90 | 300
Koenigsegg Jesko Absolut | 8.54 | 305.4 | wiki unverified
Chevrolet Corvette ZR1X (C8) | 8.9 | 249.4
Porsche Taycan Turbo GT | 9.06 | 243.9
Bugatti Chiron Super Sport | 9.1 | 259.1
Lucid Air Sapphire | 9.1 | 251.1
Tesla Model S Plaid | 9.264 | 244.3
Bugatti Chiron Sport | 9.4 | 254.3
Lamborghini Revuelto | 9.4 | 235
Ferrari SF90 Stradale | 9.5 | 238.2
Lotus Evija | 9.5 | 276.2
Chevrolet Corvette ZR1 (C8) | 9.5 | 239.8
Ferrari 296 GTB | 9.6 | 240.8
Porsche 911 Turbo S (992.2) | 9.7 | 228.5
Porsche 918 Spyder | 9.7 | 233.4
McLaren P1 | 9.8 | 239.6
Bugatti Veyron Super Sport | 9.9 | 239
McLaren 720S | 9.9 | 238.5
Porsche 911 Turbo S (992) | 9.9 | 223.7
Bugatti Veyron | 10.1 | 228.5
Porsche 911 GT2 RS (991) | 10.1 | 221.9
McLaren Senna | 10.1 | 237.3
Ferrari 488 Pista | 10.1 | 231.9
Lamborghini Huracán Performante | 10.2 | 218.9
Lamborghini Aventador SVJ | 10.3 | 219.5
Porsche Taycan Turbo S | 10.3 | 214.5
McLaren Artura | 10.3 | 225.3
Lamborghini Aventador | 10.4 | 218.9
Lamborghini Aventador SV | 10.4 | 216.8
McLaren 650S | 10.4 | 219
Lamborghini Huracán | 10.4 | 217.3
Mercedes-AMG GT 63 S E Performance | 10.4 | 217.3
Ferrari 812 Superfast | 10.5 | 222
Chevrolet Corvette Z06 (C8) | 10.5 | 211
McLaren 570S | 10.5 |
Lamborghini Huracán STO | 10.5 | 219
Rivian R1S Quad | 10.5 | 206.3
Audi R8 V10 Plus | 10.51 |
Tesla Model S P100D | 10.51 | 201.2
BMW M5 CS | 10.6 | 209.2
Chevrolet Corvette E-Ray | 10.6 | 206
Mercedes-AMG GT Black Series | 10.6 | 218
Ford Shelby GT500 | 10.61 | 214
Porsche 911 Turbo S (997) | 10.7 | 207.4
McLaren 12C | 10.7 | 215.7
Dodge Challenger SRT Demon | 10.7 |
BMW M8 Competition | 10.7 | 207.6
Mercedes-AMG GT 63 S 4MATIC+ | 10.7 | 207.6
LaFerrari | 10.738 | 217
McLaren F1 | 10.8 | 229
BMW M5 Competition | 10.8 | 209.2`;

const STOCK_100 = `
Rimac Nevera R | 1.72
Aspark Owl | 1.72 | | whichcar claimed
Pininfarina Battista | 1.86 | | whichcar measured
Audi RS e-tron GT performance | 2.19
Porsche 911 Turbo S (992) | 2.5
Tesla Model S Plaid | 2.5
Porsche 918 Spyder | 2.53
Porsche 911 GT2 RS (991) | 2.55
Lamborghini Huracán Performante | 2.6
Porsche Taycan Turbo S | 2.6
Bugatti Veyron Super Sport | 2.7
Porsche 911 Turbo S (991.2) | 2.7
McLaren 720S | 2.7
Audi R8 V10 Plus | 2.8
Lamborghini Aventador SV | 2.8 | | wiki unverified
Mercedes-AMG GT 63 S E Performance | 2.8
McLaren 570S | 2.9
BMW M5 Competition | 2.9
Ferrari 488 Pista | 2.9
Tesla Model S Performance | 2.9
BMW M5 CS | 2.9
Chevrolet Corvette Stingray (C8) | 2.9 | | wiki unverified
Ferrari 296 GTB | 2.9
Mercedes-AMG GT 63 S 4MATIC+ | 2.99
McLaren 675LT | 3.0
Ferrari 812 Superfast | 3.0
BMW M8 Competition | 3.0
Nissan GT-R Nismo | 3.0
Porsche Panamera Turbo S | 3.0
Porsche 911 GT3 (992) | 3.0`;

const STOCK_200 = `
Pininfarina Battista | 4.75 | | whichcar measured
Aspark Owl | 4.76 | | whichcar claimed
Ferrari F80 | 5.75 | | f80 claimed
McLaren W1 | 5.8 | | w1 claimed
Porsche 918 Spyder | 7.4 | | sport measured
McLaren Senna | 7.6 | | sport measured
McLaren 720S | 7.6 | | sport measured
Ferrari 488 Pista | 7.9 | | sport measured
McLaren 675LT | 8.0 | | sport measured
Porsche 911 GT2 RS (991) | 8.5 | | sport measured
Gumpert Apollo Sport | 9.5 | | sport measured
Koenigsegg CCR | 9.6 | | sport measured
Koenigsegg Jesko | 5.8
Koenigsegg One:1 | 5.8
SSC Tuatara | 6
SSC Ultimate Aero | 6
Rimac Concept One | 6.2
McLaren Speedtail | 6.4
Bugatti Chiron | 6.5
Koenigsegg Regera | 6.6
Bugatti Veyron Super Sport | 6.7
LaFerrari | 6.8
McLaren P1 | 6.8
Koenigsegg Agera RS | 7.5
Ferrari F8 Tributo | 7.8
Hennessey Venom GT | 8
Pagani Huayra BC | 8.1
Dodge Challenger SRT Demon | 8.5
Ferrari 812 Superfast | 8.5
Nissan GT-R Nismo | 8.6
Ferrari 488 GTB | 8.7
Ariel Atom 500 V8 | 8.8
Lamborghini Aventador SVJ | 8.8
McLaren 600LT | 8.8
Zenvo ST1 | 8.9
Ferrari F12 Berlinetta | 9.1
Lamborghini Aventador SV | 9.1
Lamborghini Huracán Performante | 9.1
McLaren 570S | 9.2`;

const STOCK_100_200 = `
Pininfarina Battista | 2.89 | | whichcar derived
Aspark Owl | 3.04 | | whichcar claimed
Porsche 918 Spyder | 4.8 | | sport derived`;

const TUNED_100 = `
Lamborghini Huracán Twin Turbo, AMS | 1.53 | | huracan claimed | 0-97 км/год (0-60 миль)
Nissan GT-R R35 Alpha Omega, AMS | 1.53 | | alpha claimed | 0-97 км/год (0-60 миль)
Manhart MH8 800 (M8 Competition) | 2.6 | | mh8
HGP Audi RS6 C8 Stage 2 | 2.8 | | hgp6
MTM RS3R (Audi RS3 8Y) | 3.1 | | rs3r
Brabus Rocket (CLS) | 3.2 | | rocket unverified
Audi RS3, 666 к.с. | 3.21 | | rs3 measured
Brabus Rocket 900 (S 65) | 3.7 | | rocket unverified
Manhart TR 850 (911 Turbo S) | 2.4 | | tr850
Brabus 900 Rocket R (911 Turbo S) | 2.5 | | brabusR
Brabus Rocket 900 (AMG GT 63 S) | 2.8 | | brabus900`;

const TUNED_200 = `
Lamborghini Huracán Twin Turbo, AMS | 3.37 | | huracan claimed | 0-209 км/год (0-130 миль)
HGP Audi RS6 C8 Stage 2 | 8.3 | | hgp6
Brabus Rocket 900 (S 65) | 9.1 | | rocket unverified
Audi RS3, 666 к.с. | 9.62 | | rs3 measured
Brabus Rocket 800 (CLS) | 9.8 | | rocket unverified
Brabus Rocket (CLS) | 10.0 | | rocket unverified
Brabus 900 Rocket R (911 Turbo S) | 7.2 | | brabusR
Brabus Rocket 900 (AMG GT 63 S) | 9.7 | | brabus900
Brabus E V12 | 9.9 | | brabusE`;

const TUNED_100_200 = `
Lamborghini Huracán Twin Turbo, AMS | 1.84 | | huracan derived | 97-209 км/год (60-130 миль)
Dodge Viper ACR Twin Turbo, Calvo Motorsports | 2.93 | | acr measured | 97-209 км/год (60-130 миль)
HGP Audi RS6 C8 Stage 2 | 5.5 | | hgp6 derived
MTM RS3R (Audi RS3 8Y) | 6.4 | | rs3r
Audi RS3, 666 к.с. | 6.41 | | rs3 derived
VW Golf R Mk7 Stage 2 E85, Ecotune | 7.90 | | ecotune
Audi RS6/RS7 C8 Stage 4, 1260 к.с. | 3.87 | | rs6a
Brabus 900 Rocket R (911 Turbo S) | 4.7 | | brabusR
Audi RS6 C8 QST, гібридні турбіни | 4.74 | | rs6b
Audi RS6/RS7 C8 QST Stage 2+ | 5.50 | | rs6c
Manhart MH8 800 (M8 Competition) | 5.7 | | mh8
Brabus Rocket 900 (AMG GT 63 S) | 6.9 | | brabus900`;

/** Приватних власників не називаємо, лише авто і майстерню */
const TUNED_402 = `
Lamborghini Huracán Twin Turbo, JM Imports | 8.7 | | carwow measured
Nissan GT-R R35 4.1, 1600 к.с. | 8.9 | | carwow measured
BMW M240i G42, 1000 к.с. | 9.1 | | carwow measured
Audi R8 V10 Twin Turbo, 1200 к.с. | 9.4 | | carwow measured
VW Golf R Mk7 з мотором RS3, 1000 к.с. | 9.5 | | carwow measured
Porsche 911 Turbo S (991), ES Motor | 9.6 | | carwow measured
BMW M5 F90, 1000 к.с. | 9.6 | | carwow measured
McLaren 720S, 1100 к.с. | 9.7 | | carwow measured
VW Golf R Mk7 з мотором RS3, 916 к.с. | 9.75 | 249.8 | golfRs3 claimed
Honda Integra Type R AWD, 922 к.с. | 9.8 | | carwow measured
BMW M4 Competition G82, 1000 к.с. | 9.8 | | carwow measured
Audi RS6/RS7 C8 QST Stage 2+ | 10.40 | | rs6c claimed
VW Golf R Mk7 Stage 2 E85, Ecotune | 10.72 | 203.3 | ecotune claimed
Audi RS3, 666 к.с. | 10.74 | | rs3 measured
Nissan GT-R R35, T1 Race | 6.40 | 376.6 | gtr claimed
Nissan GT-R R35, ETS | 6.541 | 362.1 | ets claimed
Audi R8 Twin Turbo, Underground Racing | 6.94 | 350.8 | r8 claimed
Lamborghini Huracán Twin Turbo, AMS | 6.98 | 339.6 | huracan claimed
Lamborghini Huracán Twin Turbo, Underground Racing | 7.28 | 325.1 | huracanU claimed
Nissan GT-R R35 Alpha Omega, AMS | 7.485 | 310.6 | omega claimed
Toyota Supra A90 | 7.75 | 294.5 | supra claimed
Audi R8 V10 Twin Turbo (рекорд Індії) | 8.84 | | r8in claimed
Audi S5 Sportback B9, 034Motorsport | 9.893 | 228.8 | m034a claimed
Audi SQ5 B9, 034Motorsport | 9.995 | 217.8 | m034b claimed
Audi S4 B8, 034Motorsport | 10.395 | 201.2 | m034c claimed`;

function table(text: string, metric: Metric, cls: RecordClass, source: Source, basis: Basis): Row[] {
  return text.trim().split('\n').map((line) => {
    const [car, time, trap = '', origin = '', note] = line.split('|').map((s) => s.trim());
    const [src = source, rowBasis = basis] = origin ? (origin.split(' ') as [Source, Basis?]) : [];
    const [sourceName, sourceUrl] = SOURCES[src];
    return { metric, class: cls, car, timeS: Number(time), trapKmh: trap ? Number(trap) : null, basis: rowBasis, sourceName, sourceUrl, note };
  });
}

const all: Row[] = [
  ...table(STOCK_402, '402', 'stock', 'wiki', 'measured'),
  ...table(STOCK_100, '0-100', 'stock', 'wiki', 'measured'),
  ...table(STOCK_200, '0-200', 'stock', 'guru', 'unverified'),
  ...table(STOCK_100_200, '100-200', 'stock', 'sport', 'derived'),
  ...table(TUNED_100, '0-100', 'tuned', 'brabusR', 'claimed'),
  ...table(TUNED_200, '0-200', 'tuned', 'brabusR', 'claimed'),
  ...table(TUNED_100_200, '100-200', 'tuned', 'brabusR', 'claimed'),
  ...table(TUNED_402, '402', 'tuned', 'carwow', 'measured'),
];

/** Усе, що знайшлося; топ-50 відбирає сторінка вже після фільтрів. */
export const records: RecordEntry[] = all
  .map((r) => ({ ...r, note: r.note ?? null, ...describeCar(r.car) }))
  .sort((a, b) => a.timeS - b.timeS);
