import type { RecordEntry } from './records';
import type { CatalogCar } from './types';

/**
 * Англійська для українських слів у даних. Самі дані не чіпаємо: з назви авто складається slug,
 * а він записаний у старих викликах і рекордах гравців.
 */
const SPECS: Record<string, string> = {
  'Nissan GT-R R35, T1 Race': 'Two 80 mm Garrett turbos, GR6 gearbox; over 2600 hp at the wheels',
  'Nissan GT-R R35 Alpha Omega, AMS': 'Block enlarged by 0.5 l, ported heads, camshafts, bigger turbos and throttle bodies, reinforced gearbox; 545 → ~2000 hp',
  'Lamborghini Huracán Twin Turbo, AMS': 'Two Garrett G45-1600 turbos, AWD; 2800 hp at the wheels in the 6.98 s run',
  'Lamborghini Huracán Twin Turbo, JM Imports': 'Twin turbo, new ECU, forged engine, reinforced gearbox, fuel system; 630 → 1800 hp, 1500 Nm',
  'Nissan GT-R R35 4.1, 1600 к.с.': 'Displacement 3.8 → 4.1, bigger turbos, reinforced gearbox; 545 → 1600 hp, 1500 Nm',
  'BMW M240i G42, 1000 к.с.': 'Bigger turbo, rebuilt engine; 374 → 1000 hp',
  'Audi R8 V10 Twin Turbo, 1200 к.с.': 'Two big turbos; 620 → 1200 hp',
  'VW Golf R Mk7 з мотором RS3, 1000 к.с.': '2.5 five-cylinder from the RS3; ~300 → 1000+ hp',
  'VW Golf R Mk7 з мотором RS3, 916 к.с.': '2.5 five-cylinder, 7-speed DCT and AWD from the RS3; 916 hp, 1014 Nm',
  'Porsche 911 Turbo S (991), ES Motor': 'Displacement 3.8 → 4.2; 1400 hp, 1200 in this run',
  'McLaren 720S, 1100 к.с.': '4.0 V8 biturbo, RWD; 1100 hp',
  'Honda Integra Type R AWD, 922 к.с.': 'Big turbo, sequential gearbox, FWD → AWD; 220 → 922 hp',
  'MTM Audi RS6 C8, 1001 к.с.': 'Bigger turbos, intake, exhaust with a 300-cell catalyst, gearbox tune; 600 → 1001 hp, 1250 Nm',
  'HGP Audi RS6 C8 Stage 2': 'Reworked turbos, intake pipes, bigger airbox, ECU; 600 → 962 hp, 1250 Nm',
  'Audi RS6 C8 QST, гібридні турбіни': 'Stage 3, TTE1020 turbos, Eventuri intake, water-methanol, gearbox tune; 913 hp (+337), 1135 Nm (+278)',
  'Audi RS6/RS7 C8 QST Stage 2+': 'Stock turbos, downpipes, Eventuri intake, CSF intercoolers; 795-810 hp, 1100-1150 Nm; 830-850 hp with water-methanol',
  'MTM RS3R (Audi RS3 8Y)': 'Stage 3: new turbo, intake manifold, ECU; 400 → 653 hp, 750 Nm',
  'VW Golf R Mk7 Stage 2 E85, Ecotune': 'Stock IS38 turbo, E85, R600 intake, Scorpion downpipe, APR intercooler, clutch and DSG tune',
  'Manhart MH8 800 (M8 Competition)': 'Turbo kit, intercooler, ECU; 625 → 823 hp, 750 → 1050 Nm',
  'Brabus 900 Rocket R (911 Turbo S)': 'Brabus turbos, Inconel exhaust; 650 → 900 hp, 1000 Nm',
  'Brabus Rocket 900 (AMG GT 63 S)': 'Displacement 4.0 → 4.4, new turbos; 900 hp, 1250 Nm (limited to 1050)',
  'Brabus Rocket 900 (S 65)': 'Bigger turbo compressors, 80 mm downpipes, intake, exhaust; 900 hp, 1500 Nm (limited to 1200)',
  'Brabus Rocket 800 (CLS)': 'V12 biturbo, carbon intake, 4 intercoolers, exhaust, ECU; 800 hp, 1420 Nm (limited to 1100)',
  'Brabus Rocket (CLS)': 'V12 biturbo, displacement 5.5 → 6.2; 730 hp, 1320 Nm (limited to 1100)',
};

const TERMS = [
  ['з мотором RS3', 'with RS3 engine'],
  ['гібридні турбіни', 'hybrid turbos'],
  ['рекорд Індії', 'Indian record'],
  ['системна', 'combined'],
  ['дизель', 'diesel'],
  ['США', 'US'],
  ['км/год', 'km/h'],
  ['миль', 'mph'],
  ['к.с.', 'hp'],
  ['Нм', 'Nm'],
] as const;

const english = (text: string) => TERMS.reduce((s, [uk, en]) => s.replaceAll(uk, en), text);

export const englishCar = (car: CatalogCar): CatalogCar => ({
  ...car,
  name: english(car.name),
  engine: { ...car.engine, name: english(car.engine.name) },
  gearbox: { ...car.gearbox, name: english(car.gearbox.name) },
});

export const englishRecord = (r: RecordEntry): RecordEntry => ({
  ...r,
  car: english(r.car),
  spec: r.spec && (SPECS[r.car] ?? english(r.spec)),
  note: r.note && english(r.note),
});
