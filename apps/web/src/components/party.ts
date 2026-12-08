import type { Tr } from "@/lib/i18n";
import { QUARTER_MILE } from "@402/core";
import { MUSCLE, SKYLINE } from "@/lib/car-models";
import { PARTY } from "@/lib/coast";
import { drawPeople, limb, line, type Person } from "./crowd";
import { drawModel } from "./draw-car";

type G = CanvasRenderingContext2D;

const person = (x: number, kind: Person["kind"], extra: Partial<Person> = {}): Person => ({
  x, kind, woman: false, height: 1.8, top: "#f2f3f5", bottom: "#1d2230", hair: "#2a1a12", skin: "#e2ad88", phase: x, ...extra,
});

/** Лінія там, де її перетинає передній бампер: x авто це його задній край. */
const LINE = QUARTER_MILE + 4.7;
const JUDGES = [
  person(LINE - 0.9, "clock", { top: "#f08a24", hair: "#14110f" }),
  person(LINE + 1.1, "board", { top: "#f08a24", hair: "#7a3f1d", height: 1.74 }),
];
/** Гості: кремезний лисий хлопець у чорній майці біля маслкара й білявий друг біля Skyline. */
const MUSCLE_AT = LINE + 2.6;
const SKYLINE_AT = MUSCLE_AT + MUSCLE.length + 2.1;
const GUESTS = [
  person(MUSCLE_AT + MUSCLE.length + 0.5, "beer", { top: "#08090c", tank: true, bald: true, cross: true, build: 1.22, height: 1.84, skin: "#c98f68", bottom: "#27303f", bottle: "#e9b93a" }),
  person(MUSCLE_AT + MUSCLE.length + 1.55, "idle", { top: "#f4f6f8", hair: "#dcb765", height: 1.87, bottom: "#36507c", skin: "#f0c3a0" }),
];

/** Натовп стоїть між баром і сценою та по боках. */
const BAR = PARTY - 1.6;
const STAGE = PARTY + 6.6;
const FANS = [...line(PARTY - 9, 9, 2), ...line(BAR + 3.3, 6, 11), ...line(STAGE + 4.4, 11, 6)];
const BARMAN = person(BAR + 1.4, "idle", { top: "#15171d", hair: "#14110f" });
const DJ = person(STAGE + 2, "dj", { top: "#d7263d", hair: "#14110f", skin: "#a86f4a" });
const LIGHTS = ["#ff2d78", "#22d3ee", "#a855f7", "#facc15"];

function neon(g: G, text: string, x: number, y: number, size: number, color: string) {
  g.save();
  g.font = `italic 800 ${size}px system-ui, sans-serif`;
  g.textAlign = "center";
  g.shadowColor = g.fillStyle = color;
  g.shadowBlur = 16;
  g.fillText(text, x, y);
  g.restore();
}

/** Фініш: двоє суддів і двоє гостей зі своїми авто. */
export function drawFinish(g: G, sx: (m: number) => number, ground: number, scale: number, width: number, time: number, res: number) {
  if (sx(LINE - 3) > width || sx(SKYLINE_AT + 6) < 0) return;
  for (const [model, at, paint] of [[MUSCLE, MUSCLE_AT, "#08090c"], [SKYLINE, SKYLINE_AT, "#a3abb7"]] as const) {
    g.save();
    g.translate(sx(at), ground);
    g.scale(scale * 0.86, -scale * 0.86);
    drawModel(g, model, { x: 0.1, kmh: 0, braking: false, flame: false, paint, glow: model === MUSCLE ? "#7f1d1d" : "#2563eb", caliper: "#e0262f", res });
    g.restore();
  }
  drawPeople(g, [...JUDGES, ...GUESTS], sx, ground + 3, scale * 1.06, width, time, 0);
}

/** Вечірка на місці зупинки. joy від 0 до 1: водії доїхали. */
export function drawParty(g: G, sx: (m: number) => number, ground: number, scale: number, width: number, time: number, joy: number, tr: Tr) {
  if (sx(PARTY - 14) > width || sx(PARTY + 24) < 0) return;
  const s = scale * 0.8;
  const beat = Math.max(0, Math.sin(time * Math.PI * 4.2)) ** 3;
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = color;
    g.fillRect(sx(x), ground - (y + h) * s, w * s, h * s);
  };

  // Світломузика: промені гуляють небом
  g.save();
  g.globalCompositeOperation = "lighter";
  LIGHTS.forEach((color, i) => {
    const from = sx(STAGE) + (0.4 + i * 1.1) * s;
    const base = ground - 2.9 * s;
    const angle = -Math.PI / 2 + Math.sin(time * (0.9 + i * 0.23) + i * 1.9) * 0.85;
    const reach = 7 * s;
    const beam = g.createRadialGradient(from, base, 0, from, base, reach);
    beam.addColorStop(0, color);
    beam.addColorStop(1, "transparent");
    g.globalAlpha = 0.22 + 0.2 * joy + 0.15 * beat;
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(from, base);
    g.lineTo(from + Math.cos(angle - 0.09) * reach, base + Math.sin(angle - 0.09) * reach);
    g.lineTo(from + Math.cos(angle + 0.09) * reach, base + Math.sin(angle + 0.09) * reach);
    g.fill();
  });
  g.restore();

  // Бар: задня стінка з пляшками, бармен, стійка, навіс
  box("#1c1420", BAR, 0, 3, 2.4);
  for (const shelf of [1.35, 1.8]) {
    box("#5b3a22", BAR + 0.15, shelf, 2.7, 0.05);
    for (let k = 0; k < 11; k++) box(["#3f8f3a", "#e9b93a", "#b5442e", "#7fb6d9"][(k * 3 + (shelf > 1.5 ? 1 : 0)) % 4], BAR + 0.28 + k * 0.23, shelf + 0.05, 0.08, 0.24);
  }
  drawPeople(g, [BARMAN], sx, ground, scale, width, time, 0);
  box("#6b4126", BAR - 0.1, 0, 3.2, 0.98);
  box("#a36a3f", BAR - 0.2, 0.98, 3.4, 0.08);
  for (let k = 0; k < 8; k++) box(k % 2 ? "#f4efe4" : "#c62f3b", BAR - 0.2 + k * 0.425, 2.4, 0.425, 0.28);
  neon(g, tr("БАР", "BAR"), sx(BAR) + 1.5 * s, ground - 2.85 * s, s * 0.55, "#ff4f9a");

  // Сцена з діджеєм
  box("#14151d", STAGE, 0, 4, 0.75);
  box("#2a2d3a", STAGE, 2.85, 4, 0.1);
  box("#2a2d3a", STAGE, 0.75, 0.08, 2.1);
  box("#2a2d3a", STAGE + 3.92, 0.75, 0.08, 2.1);
  drawPeople(g, [DJ], sx, ground - 0.75 * s, scale, width, time, joy);
  box("#0b0c11", STAGE + 1.1, 0.75, 1.8, 0.95);
  for (let k = 0; k < 12; k++) box(LIGHTS[k % 4], STAGE + 1.2 + k * 0.135, 0.85, 0.09, 0.08 + 0.6 * Math.abs(Math.sin(time * (5 + (k % 5)) + k * 2)));
  for (const x of [STAGE + 0.12, STAGE + 3.08]) {
    box("#0b0c11", x, 0.75, 0.8, 1.5);
    for (const [y, r] of [[1.15, 0.28], [1.78, 0.2]]) {
      g.fillStyle = "#343846";
      g.beginPath();
      g.arc(sx(x) + 0.4 * s, ground - y * s, r * s * (1 + beat * 0.12), 0, 7);
      g.fill();
      g.fillStyle = "#12141b";
      g.beginPath();
      g.arc(sx(x) + 0.4 * s, ground - y * s, r * s * 0.45, 0, 7);
      g.fill();
    }
  }

  // Гірлянда над усіма
  const from = sx(PARTY - 9);
  const to = sx(STAGE + 13);
  for (let k = 0; k <= 44; k++) {
    const x = from + ((to - from) * k) / 44;
    if (x < 0 || x > width) continue;
    g.fillStyle = LIGHTS[(k + Math.floor(time * 3)) % 4];
    g.beginPath();
    g.arc(x, ground - (3.6 - Math.sin(((k % 11) / 11) * Math.PI) * 0.45) * s, Math.max(1.5, s * 0.045), 0, 7);
    g.fill();
  }
  drawPeople(g, FANS, sx, ground + 2, scale, width, time, 0.25 + joy * 0.75);
}

/** Конфеті поверх авто, поки радіють. */
export function drawConfetti(g: G, width: number, height: number, time: number, joy: number) {
  if (joy <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, joy);
  for (let k = 0; k < 70; k++) {
    const fall = (time * (0.16 + (k % 7) * 0.025) + k * 0.137) % 1;
    const x = ((k * 97.3) % 100) / 100;
    g.fillStyle = LIGHTS[k % 4];
    g.fillRect(x * width + Math.sin(time * 2 + k) * 14, fall * height * 0.9, 5, 2 + 4 * Math.abs(Math.sin(time * 6 + k)));
  }
  g.restore();
}

/** Неон біля дороги, щоб ніч не була порожньою. */
export function drawSigns(g: G, sx: (m: number) => number, ground: number, scale: number, width: number) {
  for (const [at, text, color] of [[62, "TYRES", "#22d3ee"], [148, "402", "#ff5a1f"], [236, "GARAGE", "#a855f7"], [331, "TURBO", "#ff2d78"], [480, "SLOW DOWN", "#facc15"], [560, "PARTY →", "#ff2d78"]] as const) {
    const x = sx(at);
    if (x < -200 || x > width + 200) continue;
    const y = ground - Math.min(2.3 * scale, ground * 0.62);
    limb(g, "#2c2f3b", 3, [[x, ground - 6], [x, y]]);
    neon(g, text, x, y, Math.max(13, Math.min(26, scale * 0.5)), color);
  }
}
