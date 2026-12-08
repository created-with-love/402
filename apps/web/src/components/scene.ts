import { type CatalogCar, QUARTER_MILE, type Stage, type Weather } from "@402/core";
import { chassis, title } from "@/lib/car";
import { modelOf, paints } from "@/lib/car-models";
import { type Look, loudness, poseOf } from "@/lib/look";
import { PARTY } from "@/lib/coast";
import type { Tr } from "@/lib/i18n";
import { drawPeople, STARTERS } from "./crowd";
import { drawModel } from "./draw-car";
import { drawRoadside, drawSnowRoad, drawStars, drawSun, drawWeather, SKY } from "./weather";
import { drawConfetti, drawFinish, drawParty, drawSigns } from "./party";

export interface TrackCar {
  kmh: number;
  gear: number;
  x: number;
  spin: boolean;
  braking?: boolean;
  /** Гріє шини перед стартом */
  burnout?: boolean;
}

export interface View {
  cars: CatalogCar[];
  stages?: readonly Stage[];
  /** Власний вигляд авто, якщо він є */
  looks?: readonly (Look | null | undefined)[];
  state: TrackCar[];
  weather: Weather;
  /** Показ на головній: підписи без «Ти» і «Суперник» */
  demo: boolean;
  confetti?: boolean;
  /** Змінюється на кожній ідеальній передачі: вогонь, іскри, ударна хвиля */
  perfect?: number;
  colors: string[];
  tr: Tr;
}

interface Puff {
  lane: number;
  x: number;
  y: number;
  born: number;
}
interface Spark extends Puff {
  vx: number;
  vy: number;
}

const SMOKE_LIFE = 1.6;
const SPARK_LIFE = 0.45;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smoothstep = (from: number, to: number, n: number) => {
  const k = clamp((n - from) / (to - from));
  return k * k * (3 - 2 * k);
};

/** М'яка кругла пляма: готова картинка набагато дешевша за градієнт на кожну хмарку. */
function blob(rgb: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, `rgb(${rgb} / 1)`);
  fill.addColorStop(0.5, `rgb(${rgb} / 0.4)`);
  fill.addColorStop(1, `rgb(${rgb} / 0)`);
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  return c;
}

/**
 * Камера прив'язана до мого авто й залежить від розриву неперервно: поки суперник близько, в кадрі обоє,
 * далі кадр плавно повертається до мене. Жодних перемикань «або-або», тому картинка не стрибає.
 */
function frameFor(me: TrackCar, rival: TrackCar, w: number, h: number) {
  const gap = Math.abs(me.x - rival.x);
  const solo = Math.min(w / 11, h / 3.35);
  // Скільки метрів щонайбільше вміщує кадр: на телефоні менше, інакше авто стають цятками
  const span = w < 600 ? 20 : 34;
  const alone = smoothstep(span * 0.4, span * 1.1, gap);
  const arrived = smoothstep(PARTY - 60, PARTY - 8, me.x);
  const both = Math.max(w / span, Math.min(solo, (w * 0.8) / (gap + 6)));
  // На вечірці кадр ширший, щоб умістилися бар, сцена й гірлянда
  const party = Math.min(solo, Math.max(h / 5.6, w / 16));
  const scale = mix(mix(both, solo * 0.8, alone), party, arrived * Math.max(alone, 1 - smoothstep(6, 20, gap)));
  const ahead = 0.12 + (Math.max(0, me.x - rival.x) * both) / w;
  return { scale, at: mix(ahead, 0.2, alone) };
}

export class Scene {
  private readonly g: CanvasRenderingContext2D;
  private readonly smoke = blob("205 210 222");
  private readonly lamp = blob("255 190 110");
  private weather: Weather = "clear";
  /** На мокрому відбиття яскравіші й з-під коліс летить вода або сніг */
  private wet = 0;
  private puffs: Puff[] = [];
  private sparks: Spark[] = [];
  private skids: { lane: number; from: number; to: number }[] = [];
  private shifts: { gear: number; at: number }[] = [];
  private view: { scale: number; at: number } | null = null;
  private cars: CatalogCar[] | null = null;
  private lastX = 0;
  private launched = -9;
  private perfect = 0;
  private boosted = -9;
  private joy = 0;
  private last = 0;

  constructor(
    private readonly el: HTMLCanvasElement,
    /** Без тряски, диму й конфеті */
    private readonly calm: boolean,
    /** Полотно поза сторінкою, для відео: розмір не береться з розкладки */
    private readonly fixed?: { w: number; h: number },
  ) {
    this.g = el.getContext("2d")!;
  }

  draw({ cars, stages = [0, 0], looks = [], state, weather, demo, confetti, perfect = 0, colors, tr }: View, now: number) {
    const { el, g } = this;
    this.weather = weather;
    this.wet = weather === "rain" || weather === "snow" ? 1 : 0;
    const w = this.fixed?.w ?? el.clientWidth;
    const h = this.fixed?.h ?? el.clientHeight;
    if (!w || !h) return;
    const dpr = this.fixed ? 1 : Math.min(2, window.devicePixelRatio);
    const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
    if (el.width !== pw || el.height !== ph) {
      el.width = pw;
      el.height = ph;
      this.view = null;
    }
    const dt = Math.min(0.1, now - this.last);
    this.last = now;
    const time = this.calm ? 0 : now;

    // Новий заїзд починається з чистої траси
    const [me, rival] = state;
    if (cars !== this.cars || me.x < this.lastX - 5) {
      this.cars = cars;
      this.view = null;
      this.puffs = [];
      this.sparks = [];
      this.skids = [];
      this.shifts = [];
      this.joy = 0;
      this.launched = -9;
    }
    if (this.lastX <= 0.01 && me.x > 0.01) this.launched = now;
    this.lastX = me.x;

    if (perfect !== this.perfect) {
      this.perfect = perfect;
      if (perfect && !this.calm) {
        this.boosted = now;
        for (let k = 0; k < 22; k++) this.sparks.push({ lane: 0, x: me.x + 0.1, y: 0.25, born: now, vx: me.kmh / 3.6 - 3 - Math.random() * 12, vy: Math.random() * 4 });
      }
    }
    const boost = clamp(1 - (now - this.boosted) / 0.7);

    const goal = frameFor(me, rival, w, h);
    const ease = this.calm || !this.view ? 1 : 1 - Math.exp(-dt / 0.28);
    const view = (this.view = { scale: mix(this.view?.scale ?? 0, goal.scale, ease), at: mix(this.view?.at ?? 0, goal.at, ease) });

    // Тряска на старті й короткий ривок на кожній передачі
    const sinceShift = now - (this.shifts[0]?.at ?? -9);
    const kick = this.calm ? 0 : Math.exp(-Math.max(0, sinceShift) * 9);
    const shake = this.calm ? 0 : 3.5 * Math.exp(-(now - this.launched) * 2.6) + kick * 1.5 + boost * boost * 3;
    const scale = view.scale * (1 + kick * 0.02 + boost * boost * 0.07);
    const camera = me.x - (view.at * w) / scale;
    const sx = (metres: number) => (metres - camera) * scale;
    const road = h * 0.56;
    const lanes = [h - 30, h * 0.69];
    const res = Math.ceil(Math.min(w / 11, h / 3.35) * 1.06 * dpr);

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#07080d";
    g.fillRect(0, 0, w, h);
    g.save();
    if (shake > 0.05) g.translate(Math.sin(now * 83) * shake, Math.sin(now * 97) * shake * 0.6);

    this.backdrop(w, h, road, lanes, camera, sx, time);
    const joyGoal = me.x > PARTY - 45 || rival.x > PARTY - 25 ? 1 : 0;
    this.joy += (joyGoal - this.joy) * Math.min(1, dt * 2.5);
    const startHype = me.burnout ? 0.6 : me.x < 60 && now - this.launched < 4 ? 1 : 0.1;
    drawRoadside(g, sx, road, scale, w, time, me.x);
    drawSigns(g, sx, road, scale, w);
    drawPeople(g, STARTERS, sx, road + 8, scale, w, time, startHype);
    drawParty(g, sx, road + 8, scale, w, time, this.joy, tr);
    this.markings(w, h, road, camera, scale, sx, tr);
    drawFinish(g, sx, road + 9, scale, w, time, res);

    state.forEach((s, i) => this.track(s, i, cars[i], stages[i], now));
    this.puffs = this.puffs.filter((p) => now - p.born < SMOKE_LIFE);
    this.sparks = this.sparks.filter((p) => now - p.born < SPARK_LIFE);

    g.fillStyle = "rgb(4 4 7 / 0.55)";
    for (const { lane, from, to } of this.skids) {
      if (sx(to) > 0 && sx(from) < w) g.fillRect(sx(from), lanes[lane] - 2, Math.max(2, sx(to) - sx(from)), 4);
    }

    const paint = paints(cars, looks);
    for (const i of [1, 0]) {
      const { kmh, x, braking = false, burnout } = state[i];
      const { engine, drivetrain } = cars[i];
      const size = scale * (i ? 0.94 : 1.06);
      const look = looks[i];
      const model = modelOf(cars[i], stages[i], look);
      const from = sx(x);
      if (from < w + 60 && from + (model.length + 9) * size > 0) {
        this.reflect(from, from + model.length * size, lanes[i], i ? 26 : 30, braking, colors[i]);
        g.save();
        g.translate(from, lanes[i]);
        g.scale(size, -size);
        drawModel(g, model, {
          x, kmh, braking, res, drivetrain,
          flame: engine.fuel === "petrol" && !braking && (now - (this.shifts[i]?.at ?? -9) < 0.13 + loudness(look, stages[i]) * 0.06 || (!i && kmh > 1 && boost > 0.3)),
          fire: 1 + loudness(look, stages[i]) * 0.45 + (i ? 0 : boost * 2.4),
          nitro: !i && boost > 0,
          paint: paint[i],
          ...poseOf(look, stages[i], engine.fuel === "electric", { glow: colors[i], caliper: i ? "#f2c21a" : "#e0262f" }),
          slip: burnout && !this.calm ? now * 22 : 0,
        });
        g.restore();
      }
      if (!i && boost > 0) this.wave(from + (model.length * size) / 2, lanes[0] - model.height * size * 0.45, size, boost);
      this.particles(i, lanes[i], scale, sx, now);
      if (this.wet && !this.calm && kmh > 40) {
        // Шлейф із-під задніх коліс
        for (let k = 0; k < 5; k++) {
          const r = (0.35 + k * 0.16) * scale;
          g.globalAlpha = Math.min(0.16, kmh / 1100) * (1 - k / 6);
          g.drawImage(this.smoke, from + (0.5 - k * 0.55) * scale - r, lanes[i] - (0.2 + k * 0.07 + Math.sin(now * 30 + k) * 0.03) * scale - r, r * 2, r * 2);
        }
        g.globalAlpha = 1;
      }
    }
    drawWeather(g, this.weather, w, h, time, this.calm ? 0 : me.x, me.kmh);
    this.speedLines(w, h, me, scale);
    g.restore();

    if (!this.calm && confetti) drawConfetti(g, w, h, now, this.joy);
    this.labels({ cars, looks, state, weather, demo, colors, tr }, w, h, lanes, scale, sx);
  }

  /** Ударна хвиля від ідеальної передачі */
  private wave(x: number, y: number, size: number, boost: number) {
    const { g } = this;
    const age = 1 - boost;
    g.save();
    g.globalCompositeOperation = "lighter";
    for (const [delay, color] of [[0, "#5fb4ff"], [0.15, "#ffffff"]] as const) {
      const k = clamp((age - delay) / (1 - delay));
      if (!k) continue;
      g.globalAlpha = (1 - k) * 0.8;
      g.strokeStyle = color;
      g.lineWidth = 6 * (1 - k) + 1;
      g.beginPath();
      g.ellipse(x, y, (1.2 + k * 4) * size, (0.5 + k * 1.5) * size, 0, 0, 7);
      g.stroke();
    }
    g.restore();
  }

  /** Передачі, дим, сліди й іскри одного авто. */
  private track(s: TrackCar, lane: number, car: CatalogCar, stage: Stage, now: number) {
    const shift = this.shifts[lane];
    if (!shift || s.gear !== shift.gear) {
      const up = shift && s.gear > shift.gear && s.kmh > 1 && !s.braking;
      this.shifts[lane] = { gear: s.gear, at: up ? now : -9 };
      // Опущене авто на ривку черкає асфальт
      if (up && stage === 2 && car.engine.fuel !== "electric" && !this.calm) {
        for (let k = 0; k < 14; k++) this.sparks.push({ lane, x: s.x + 0.3, y: 0.06, born: now, vx: s.kmh / 3.6 - 4 - Math.random() * 9, vy: 1 + Math.random() * 2.5 });
      }
    }
    if (this.calm || !((s.spin && s.kmh > 1) || s.burnout)) return;
    const { length, nose, base } = modelOf(car, stage);
    const rear = length - nose - base;
    const wheel = s.x + rear + (car.drivetrain === "FWD" ? base : 0);
    if (now - (this.puffs.findLast((p) => p.lane === lane)?.born ?? 0) > 0.035) this.puffs.push({ x: wheel - 0.3 + Math.random() * 0.3, y: Math.random() * 0.25, lane, born: now });
    const skid = this.skids.findLast((k) => k.lane === lane);
    if (skid && wheel - skid.to < 3) skid.to = Math.max(skid.to, wheel);
    else this.skids.push({ lane, from: wheel - 0.15, to: wheel + 0.15 });
  }

  private backdrop(w: number, h: number, road: number, lanes: number[], camera: number, sx: (m: number) => number, time: number) {
    const { g } = this;
    const tones = SKY[this.weather];
    const sky = g.createLinearGradient(0, 0, 0, road);
    sky.addColorStop(0, tones[0]);
    sky.addColorStop(0.65, tones[1]);
    sky.addColorStop(1, tones[2]);
    g.fillStyle = sky;
    g.fillRect(-8, -8, w + 16, road + 8);

    if (this.weather === "clear" || this.weather === "cool") drawStars(g, w, road, time);
    if (this.weather === "heat") drawSun(g, w, road);

    // Місто двома шарами паралакса
    for (const [depth, base, tone, lit] of [[0.35, 0.34, "#150f19", 0.12], [1, 0.2, "#0b0a10", 0.4]] as const) {
      const step = 46;
      const shift = camera * depth * 3;
      for (let i = Math.floor(shift / step) - 1; i * step - shift < w + 8; i++) {
        const seed = Math.abs(Math.sin(i * 127.1 + depth * 31) * 43758.5) % 1;
        const top = road - h * (base * (0.45 + seed * 0.75));
        const bx = i * step - shift;
        g.fillStyle = tone;
        g.fillRect(bx, top, step - (seed > 0.5 ? 0 : 9), road - top);
        g.fillStyle = `rgb(255 190 110 / ${lit})`;
        for (let k = 0; k < 8; k++) {
          if (((seed * 997 * (k + 3)) % 1) > 0.55) g.fillRect(bx + 7 + (k % 2) * 15, top + 8 + Math.floor(k / 2) * 12, 4, 5);
        }
      }
    }

    const asphalt = g.createLinearGradient(0, road, 0, h);
    asphalt.addColorStop(0, "#12131a");
    asphalt.addColorStop(1, "#252731");
    g.fillStyle = asphalt;
    g.fillRect(-8, road, w + 16, h - road + 8);
    if (this.weather === "snow") drawSnowRoad(g, w, h, road, lanes);
    g.fillStyle = "#3b3f4e";
    g.fillRect(-8, road - 9, w + 16, 5);

    // Ліхтарі та їхні відбиття на мокрому асфальті
    for (let m = Math.floor(camera / 20) * 20; sx(m) < w + 80; m += 20) {
      const x = sx(m);
      g.fillStyle = "#2c2f3b";
      g.fillRect(x, road - h * 0.42, 3, h * 0.42);
      g.globalAlpha = 0.8;
      const r = Math.min(48, h * 0.14);
      g.drawImage(this.lamp, x + 14 - r, road - h * 0.42 - r, r * 2, r * 2);
      g.globalAlpha = 0.2 + this.wet * 0.16;
      g.drawImage(this.lamp, x - 10, road - (h - road) * 0.35, 48, (h - road) * 1.5);
      g.globalAlpha = 1;
    }
  }

  private markings(w: number, h: number, road: number, camera: number, scale: number, sx: (m: number) => number, tr: Tr) {
    const { g } = this;
    g.fillStyle = "#8d93a5";
    for (let m = Math.floor(camera / 6) * 6; sx(m) < w; m += 6) g.fillRect(sx(m), h * 0.745, 2.6 * scale, 3);
    g.textAlign = "center";
    g.font = "italic 800 15px system-ui, sans-serif";
    for (const m of [0, 100, 200, 300, QUARTER_MILE]) {
      const x = sx(m + 4.7);
      if (x < -80 || x > w + 80) continue;
      if (m === QUARTER_MILE) {
        for (let k = 0; k * 9 < h - road; k++) for (let c = 0; c < 3; c++) {
          g.fillStyle = (k + c) % 2 ? "#fff" : "#111";
          g.fillRect(x + c * 9, road + k * 9, 9, 9);
        }
        // Арка над лінією
        g.fillStyle = "#d7dbe4";
        g.fillRect(x + 12, h * 0.17, 4, road - h * 0.17);
        g.fillStyle = "#ff5a1f";
        g.fillRect(x - 46, h * 0.1, 120, 26);
        g.fillStyle = "#140500";
        g.fillText(tr("ФІНІШ", "FINISH"), x + 14, h * 0.1 + 18.5);
        continue;
      }
      g.fillStyle = "rgb(255 255 255 / 0.5)";
      g.fillRect(x, road, 3, h - road);
      if (!m) continue;
      g.fillStyle = "#fff";
      g.fillText(`${m} ${tr("м", "m")}`, x, road - 18);
    }
  }

  /** Мокрий асфальт тягне вниз світло фар, ліхтарів і підсвітки. */
  private reflect(tail: number, nose: number, y: number, depth: number, braking: boolean, glow: string) {
    const { g } = this;
    g.save();
    for (const [x, width, color, alpha] of [[tail, 16, "#ff2a2a", braking ? 0.6 : 0.22], [nose - 12, 14, "#e6f0ff", 0.22], [tail + 18, nose - tail - 34, glow, 0.16]] as const) {
      if (width <= 0) continue;
      const fade = g.createLinearGradient(0, y, 0, y + depth);
      fade.addColorStop(0, color);
      fade.addColorStop(1, "transparent");
      g.globalAlpha = alpha * (1 + this.wet * 0.6);
      g.fillStyle = fade;
      g.fillRect(x, y, width, depth);
    }
    g.restore();
  }

  private particles(lane: number, ground: number, scale: number, sx: (m: number) => number, now: number) {
    const { g } = this;
    for (const p of this.puffs) {
      if (p.lane !== lane) continue;
      const age = (now - p.born) / SMOKE_LIFE;
      const r = (0.45 + age * 1.7) * scale;
      g.globalAlpha = 0.2 * (1 - age) * Math.min(1, age * 8);
      g.drawImage(this.smoke, sx(p.x - age * 1.6) - r, ground - (p.y + age * 0.9) * scale - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
    g.strokeStyle = "#ffc46b";
    g.lineWidth = 1.5;
    for (const p of this.sparks) {
      if (p.lane !== lane) continue;
      const age = now - p.born;
      const x = sx(p.x + p.vx * age);
      const y = ground - Math.max(0, p.y + p.vy * age - 4.9 * age * age) * scale;
      g.globalAlpha = 1 - age / SPARK_LIFE;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 9, y + 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  private speedLines(w: number, h: number, me: TrackCar, scale: number) {
    const speed = me.kmh / 3.6;
    if (this.calm || speed <= 25) return;
    const { g } = this;
    g.fillStyle = `rgb(255 255 255 / ${Math.min(0.16, (speed - 25) / 250)})`;
    for (let k = 0; k < 16; k++) {
      const y = ((k * 61.7) % 100) / 100;
      const x = w - ((me.x * scale * (1 + (k % 4) * 0.3) + k * 173) % (w + 200));
      g.fillRect(x, h * (0.12 + y * 0.85), speed * 1.8, 1.5);
    }
  }

  /** Підписи поверх усього; коли авто за кадром, підпис лишається біля краю зі стрілкою. */
  private labels({ cars, looks, state, demo, colors, tr }: View, w: number, h: number, lanes: number[], scale: number, sx: (m: number) => number) {
    const { g } = this;
    g.font = "700 13px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const i of [1, 0]) {
      // На вечірці підписи лише закривали б людей
      if (state[i].x > PARTY - 1) continue;
      const car = cars[i];
      const { length, height } = modelOf(car);
      const from = sx(state[i].x);
      const to = from + length * scale;
      const full = looks?.[i]?.name ? `${looks[i].name}, ${title(car)}` : `${title(car)} ${chassis(car)}`;
      const short = w < 480 ? looks?.[i]?.name || title(car) : full;
      const name = demo || (w < 480 && i) ? short : `${i ? tr("Суперник", "Rival") : tr("Ти", "You")}: ${short}`;
      const label = to < 0 ? `← ${name}` : from > w ? `${name} →` : name;
      const wide = Math.min(w - 12, g.measureText(label).width + 20);
      const x = Math.max(6, Math.min(w - wide - 6, (from + to) / 2 - wide / 2));
      // Свій підпис під авто, суперника над ним: так вони ніколи не перекриваються
      const y = to < 0 || from > w ? 8 : i ? lanes[1] - height * scale * 0.94 - 30 : h - 31;
      g.fillStyle = colors[i];
      g.beginPath();
      g.roundRect(x, y, wide, 22, 11);
      g.fill();
      g.fillStyle = "#0b0c11";
      g.fillText(label, x + wide / 2, y + 11.5, wide - 14);
    }
    g.textBaseline = "alphabetic";
  }
}
