import type { CarSpec, CurvePoint, Drivetrain, GearboxKind, Tyre } from './types';
import { CONDITIONS, powerIn, type Weather } from './weather';

/**
 * Поздовжня динаміка з фіксованим кроком. Лише + - * / і порівняння, тому результат
 * однаковий у браузері й на сервері, і заїзд можна перевірити за списком перемикань.
 *
 * Усі константи спільні для всіх авто. Підгонки під окрему модель немає навмисно:
 * інакше порівняння із заводськими даними нічого б не доводило.
 */
export const TICK = 0.001;
export const QUARTER_MILE = 402.336;

const G = 9.81;
const DRIVER_KG = 75;
const MAX_TICKS = 60_000;

/** Калібрується скриптом scripts/fit.ts одразу по всьому каталогу. */
export const MODEL = {
  grip: { touring: 0.993, sport: 1.17, performance: 1.31 } as Record<Tyre, number>,
  /** ККД трансмісії разом із втратами, яких модель не описує окремо */
  efficiency: { RWD: 0.824, FWD: 0.879, AWD: 0.84 } as Record<Drivetrain, number>,
  electricEfficiency: 0.95,
  /** Частка зчеплення, яку привід реально використовує: розподіл між осями, внутрішнє колесо */
  gripUse: { RWD: 1, FWD: 0.889, AWD: 0.865 } as Record<Drivetrain, number>,
  /** Тривалість перемикання, с, і частка тяги, що лишається на цей час */
  shiftTime: { manual: 0.209, automatic: 0.0938, dct: 0.08, single: 0 } as Record<GearboxKind, number>,
  shiftTorque: { manual: 0, automatic: 0.5, dct: 0.6, single: 1 } as Record<GearboxKind, number>,
  /** Оберти, які тримає зчеплення або гідротрансформатор на старті, як частка відсічки */
  launchRpm: { manual: 0.604, automatic: 0.4, dct: 0.498, single: 0 } as Record<GearboxKind, number>,
  /** За скільки секунд змикається зчеплення на старті */
  engageTime: { manual: 0.05, automatic: 0.203, dct: 0.319, single: 0.05 } as Record<GearboxKind, number>,
  /** Посилення моменту гідротрансформатором при нульовій швидкості */
  converterGain: 0.1,
  /** Турбіна на старті: початкова частка моменту й час виходу на повний наддув */
  boostStart: 0.606,
  boostTime: 0.828,
  /** Інерція двигуна, приведена через квадрат передатного числа */
  rotatingInertia: 0.0005,
};

export function torqueAt(curve: CurvePoint[], rpm: number): number {
  if (rpm <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [r1, t1] = curve[i];
    if (rpm <= r1) {
      const [r0, t0] = curve[i - 1];
      return t0 + ((t1 - t0) * (rpm - r0)) / (r1 - r0);
    }
  }
  return curve[curve.length - 1][1];
}

export const powerKwAt = (curve: CurvePoint[], rpm: number) => (torqueAt(curve, rpm) * rpm) / 9549.3;

/** Старт гравця: 0 звичайний, 1 замало обертів, 2 ідеальний, 3 забагато, буксує. */
export type Launch = 0 | 1 | 2 | 3;
/** Множник тяги в перші півтори секунди, однаковий для всіх авто */
const LAUNCH_DRIVE = [1, 0.8, 1.08, 0.85] as const;
const LAUNCH_TIME = 1.5;

export interface RunState {
  tick: number;
  /** м/с */
  v: number;
  /** м */
  x: number;
  /** м/с² */
  a: number;
  rpm: number;
  /** Індекс передачі від 0 */
  gear: number;
  shiftLeft: number;
  wheelspin: boolean;
}

export interface RunResult {
  zeroTo100: number | null;
  zeroTo200: number | null;
  quarterMile: number;
  trapKmh: number;
  shiftTicks: number[];
}

const RPM_PER_RADS = 9.5493;

export class Run {
  readonly state: RunState = { tick: 0, v: 0, x: 0, a: 0, rpm: 0, gear: 0, shiftLeft: 0, wheelspin: false };
  readonly shiftTicks: number[] = [];
  /** Найвигідніші оберти для перемикання з кожної передачі */
  readonly shiftPoints: number[];
  private t100: number | null = null;
  private t200: number | null = null;
  private tFinish: number | null = null;
  private trap = 0;
  /** Холодне густе повітря додає сил, спека забирає */
  private readonly power: number;

  constructor(readonly car: CarSpec, public launch: Launch = 0, readonly weather: Weather = 'clear') {
    this.power = powerIn(weather, car.engine);
    this.shiftPoints = optimalShiftPoints(car);
    this.state.rpm = this.launchRpm();
  }

  get finished() {
    return this.tFinish !== null;
  }

  private launchRpm() {
    return MODEL.launchRpm[this.car.gearbox.kind] * this.car.engine.redline;
  }

  private rpmAt(v: number, gear: number) {
    return (v / this.car.wheelRadiusM) * this.car.gearbox.ratios[gear] * this.car.finalDrive * RPM_PER_RADS;
  }

  shiftUp() {
    const s = this.state;
    if (s.shiftLeft > 0 || s.gear >= this.car.gearbox.ratios.length - 1) return;
    s.gear++;
    s.shiftLeft = MODEL.shiftTime[this.car.gearbox.kind];
    this.shiftTicks.push(s.tick);
  }

  /** Один крок. auto: коробка сама перемикає в найвигідніший момент. */
  step(auto = true) {
    const { car, state: s } = this;
    const { engine, gearbox } = car;
    if (auto && s.shiftLeft <= 0 && this.rpmAt(s.v, s.gear) >= this.shiftPoints[s.gear]) this.shiftUp();

    const ratio = gearbox.ratios[s.gear] * car.finalDrive;
    const wheelRpm = this.rpmAt(s.v, s.gear);
    const holdRpm = s.gear === 0 ? this.launchRpm() : 0;
    s.rpm = wheelRpm > holdRpm ? wheelRpm : holdRpm;

    let torque = s.rpm > engine.redline ? 0 : torqueAt(engine.curve, s.rpm) * this.power;
    const t = s.tick * TICK;
    const engage = MODEL.engageTime[gearbox.kind];
    if (t < engage) torque *= t / engage;
    if (engine.turbo && t < MODEL.boostTime) torque *= MODEL.boostStart + ((1 - MODEL.boostStart) * t) / MODEL.boostTime;
    if (gearbox.kind === 'automatic' && wheelRpm < holdRpm) torque *= 1 + MODEL.converterGain * (1 - wheelRpm / holdRpm);
    if (s.shiftLeft > 0) {
      torque *= MODEL.shiftTorque[gearbox.kind];
      s.shiftLeft -= TICK;
    }

    const { air, rolling: resistance } = CONDITIONS[this.weather];
    const mass = car.massKg + DRIVER_KG;
    const efficiency = engine.fuel === 'electric' ? MODEL.electricEfficiency : MODEL.efficiency[car.drivetrain];
    let drive = (torque * ratio * efficiency) / car.wheelRadiusM;

    const limit = this.tractionLimit(mass);
    s.wheelspin = drive > limit;
    if (s.wheelspin) drive = limit;
    if (t < LAUNCH_TIME) drive *= LAUNCH_DRIVE[this.launch];
    if (s.v * 3.6 >= car.topSpeedKmh) drive = 0;

    const drag = 0.5 * air * car.cd * car.frontalAreaM2 * s.v * s.v;
    const rolling = mass * G * (resistance + 0.00006 * s.v);
    // Обертові маси: колеса + двигун, приведений через передачу. В електромотора ротор легкий.
    const inertia = engine.fuel === 'electric' ? 1.06 : 1.04 + MODEL.rotatingInertia * ratio * ratio;
    s.a = (drive - drag - rolling) / (mass * (s.wheelspin ? 1.04 : inertia));
    if (this.launch === 3 && t < LAUNCH_TIME) s.wheelspin = true;

    const v0 = s.v;
    const x0 = s.x;
    s.v = v0 + s.a * TICK;
    if (s.v < 0) s.v = 0;
    s.x = x0 + s.v * TICK;
    s.tick++;

    if (this.t100 === null && s.v >= 100 / 3.6) this.t100 = s.tick * TICK;
    if (this.t200 === null && s.v >= 200 / 3.6) this.t200 = s.tick * TICK;
    if (this.tFinish === null && s.x >= QUARTER_MILE) {
      this.tFinish = (s.tick - 1 + (QUARTER_MILE - x0) / (s.x - x0)) * TICK;
      this.trap = s.v * 3.6;
    }
  }

  /** Межа зчеплення з перерозподілом маси від поточного прискорення. */
  private tractionLimit(mass: number) {
    const { car, state } = this;
    const { grip, winterGrip } = CONDITIONS[this.weather];
    const mu = (winterGrip ?? MODEL.grip[car.tyre] * grip[car.tyre]) * MODEL.gripUse[car.drivetrain];
    if (car.drivetrain === 'AWD') return mu * mass * G;
    const transfer = mass * state.a * car.cgHeightRatio;
    const load =
      car.drivetrain === 'RWD'
        ? mass * G * (1 - car.frontWeight) + transfer
        : mass * G * car.frontWeight - transfer;
    return mu * load;
  }

  result(): RunResult {
    if (this.tFinish === null) throw new Error('Run is not finished');
    return {
      zeroTo100: this.t100,
      zeroTo200: this.t200,
      quarterMile: this.tFinish,
      trapKmh: this.trap,
      shiftTicks: [...this.shiftTicks],
    };
  }
}

/** Перемикатися варто, коли на наступній передачі тяга на колесах уже більша. */
export function optimalShiftPoints(car: CarSpec): number[] {
  const { ratios } = car.gearbox;
  const { curve, redline } = car.engine;
  return ratios.map((r, i) => {
    if (i === ratios.length - 1) return Infinity;
    const next = ratios[i + 1];
    const limit = redline - 100;
    for (let rpm = 2000; rpm < limit; rpm += 25) {
      if (torqueAt(curve, (rpm * next) / r) * next > torqueAt(curve, rpm) * r) return rpm;
    }
    return limit;
  });
}

export interface SimulateOptions {
  /** Моменти ручних перемикань у тіках. Без них перемикає автомат. */
  shiftTicks?: number[];
  /** Їхати далі фінішу, доки не набере 200 км/год (для перевірки 0-200). */
  until200?: boolean;
  launch?: Launch;
  weather?: Weather;
}

export function simulate(car: CarSpec, { shiftTicks, until200, launch, weather }: SimulateOptions = {}): RunResult {
  const run = new Run(car, launch, weather);
  let next = 0;
  while (run.state.tick < MAX_TICKS) {
    if (run.finished && (!until200 || run.state.v >= 200 / 3.6)) break;
    if (shiftTicks && next < shiftTicks.length && run.state.tick >= shiftTicks[next]) {
      run.shiftUp();
      next++;
    }
    run.step(!shiftTicks);
  }
  return run.result();
}
