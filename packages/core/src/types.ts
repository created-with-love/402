export type Drivetrain = 'RWD' | 'FWD' | 'AWD';
export type Tyre = 'touring' | 'sport' | 'performance';
export type GearboxKind = 'manual' | 'automatic' | 'dct' | 'single';
export type Fuel = 'petrol' | 'diesel' | 'electric';
/** [об/хв, Нм] */
export type CurvePoint = [rpm: number, nm: number];

export interface EngineSpec {
  code: string;
  name: string;
  fuel: Fuel;
  turbo: boolean;
  /** 0 для електромотора; визначає звук */
  cylinders: number;
  powerKw: number;
  torqueNm: number;
  redline: number;
  curve: CurvePoint[];
}

export interface GearboxSpec {
  code: string;
  name: string;
  kind: GearboxKind;
  ratios: number[];
}

/** Усе, що потрібно фізиці, щоб проїхати заїзд. */
export interface CarSpec {
  engine: EngineSpec;
  gearbox: GearboxSpec;
  drivetrain: Drivetrain;
  tyre: Tyre;
  finalDrive: number;
  /** Споряджена маса DIN, без водія */
  massKg: number;
  cd: number;
  frontalAreaM2: number;
  /** Динамічний радіус ведучого колеса */
  wheelRadiusM: number;
  /** Частка маси на передній осі у статиці */
  frontWeight: number;
  /** Висота центру мас / колісна база */
  cgHeightRatio: number;
  topSpeedKmh: number;
}

export interface CatalogCar extends CarSpec {
  slug: string;
  make: string;
  model: string;
  generation: string;
  name: string;
  year: number;
  /** Заводські дані: еталон для перевірки, у фізику не потрапляють */
  factory: { zeroTo100: number; zeroTo200?: number };
  /** verified: ходова частина і трансмісія звірені; estimated: частина параметрів наближена */
  dataStatus: 'verified' | 'estimated';
  notes: string;
  sources: string[];
}
