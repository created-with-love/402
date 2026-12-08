import type { CarModel, Lamp, Rim, Tail } from "@/lib/car-models";

type G = CanvasRenderingContext2D;

/** На сервері, для картинки посилання, полотно робить інша бібліотека. */
export const canvases = {
  create(width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  },
};
/** x, y у метрах і радіус згладжування кута */
type P = [x: number, y: number, r: number];

export interface Pose {
  /** Пройдені метри, крутять колеса */
  x: number;
  kmh: number;
  braking: boolean;
  flame: boolean;
  /** Розмір полум'я, 1 сток */
  fire?: number;
  /** Синє полум'я ідеальної передачі */
  nitro?: boolean;
  paint: string;
  /** Колір доріжки для підсвітки під авто */
  glow: string;
  caliper: string;
  /** Бернаут: ведучі колеса крутяться на місці, метри */
  slip?: number;
  /** Ведуча вісь, для бернауту */
  drivetrain?: "RWD" | "FWD" | "AWD";
  /** На скільки метрів опущений кузов */
  low?: number;
  /** Пікселів на метр у заготовці кузова */
  res?: number;
}

/** Ламана з плавними кутами: криві лишаються в межах своїх точок, тож кузов не «роздуває». */
function smooth(points: P[]) {
  const path = new Path2D();
  const n = points.length;
  points.forEach(([x, y, r], i) => {
    const [ax, ay] = points[(i + n - 1) % n];
    const [bx, by] = points[(i + 1) % n];
    const a = Math.hypot(ax - x, ay - y);
    const b = Math.hypot(bx - x, by - y);
    const ka = Math.min(r / a, 0.5);
    const kb = Math.min(r / b, 0.5);
    const from = [x + (ax - x) * ka, y + (ay - y) * ka] as const;
    if (i) path.lineTo(...from);
    else path.moveTo(...from);
    path.quadraticCurveTo(x, y, x + (bx - x) * kb, y + (by - y) * kb);
  });
  path.closePath();
  return path;
}

function build(m: CarModel) {
  const { length: L, height: H, shape } = m;
  const tyre = shape === "suv" ? 0.37 : 0.335;
  const front = L - m.nose;
  const rear = front - m.base;
  const suv = shape === "suv";
  const soft = 1 - m.boxy * 0.65;
  const sill = suv ? 0.26 : 0.18;
  const belt = H * (suv ? 0.625 : 0.655);
  const hood = H * (suv ? 0.6 : 0.6);
  const trace = m.outline?.map((v, i): P => [(i / 40) * L, (v / 1000) * H, 0.2]);
  const lip = trace ? trace[38][1] - 0.03 : H * (suv ? 0.54 : 0.52);
  const deck = H * { sedan: 0.725, coupe: 0.725, fastback: 0.74, wagon: 0.68, hatch: 0.68, suv: 0.66 }[shape];
  const cowl = front - { sedan: 0.5, coupe: 0.56, fastback: 0.4, wagon: 0.48, hatch: 0.36, suv: 0.45 }[shape];
  const long = shape === "wagon" || shape === "hatch" || suv;
  // Задня стійка: де скло сходить на кришку багажника і де закінчується дах
  const glass = { sedan: rear - 0.1, coupe: rear - 0.3, fastback: rear - 0.56, wagon: 0.2, hatch: 0.16, suv: 0.18 }[shape];
  const roofBack = { sedan: rear + 0.56, coupe: rear + 0.55, fastback: rear + 0.6, wagon: 0.62, hatch: 0.5, suv: 0.58 }[shape];
  const roofFront = cowl - (long || m.boxy > 0.9 ? 0.68 : 0.8) * (H / 1.43);
  const peak = long ? roofFront - 0.25 : roofBack * 0.4 + roofFront * 0.6;

  const tail: P[] = [[0.16, sill + 0.03, 0.06], [0.03, 0.36, 0.1], [0, H * 0.48, 0.08]];
  const face: P[] = [[L - 0.02, lip - 0.06, 0.08], [L, 0.4, 0.1], [L - 0.05, sill + 0.02, 0.06]];
  if (trace) {
    const deckY = trace[3][1];
    const over = trace.filter(([x, y]) => x > L * 0.1 && x < L * 0.8 && y - 0.09 > belt + 0.05);
    // Задня стійка завширшки близько пів метра
    const start = over[0][0] + (long ? 0.08 : m.shape === "coupe" ? 0.36 : 0.42);
    const pane = over.filter(([x]) => x > start);
    const end = pane[pane.length - 1][0];
    // Злам Гофмайстера: задня кромка скла BMW біля основи повертає вперед
    const kink = !long && (m.grille === "kidney" || m.grille === "tall");
    const back: P[] = kink ? [[start + 0.16, belt + 0.025, 0.02], [start - 0.02, belt + 0.115, 0.035]] : [[start - 0.1, belt + 0.06, 0.04]];
    return {
      tyre, front, rear, sill, belt, hood, lip, long, glass: over[0][0], roofBack, roofFront, peak,
      deck: deckY,
      cowl: end + 0.16,
      body: smooth([...tail, ...(long ? ([[0.02, trace[1][1] - 0.22, 0.1]] as P[]) : ([[0.04, trace[2][1] - 0.02, 0.07]] as P[])), ...trace.slice(long ? 1 : 2, 39), ...face]),
      windows: smooth([...back, ...pane.filter(([x]) => !kink || x > start + 0.3).map(([x, y]): P => [x, y - 0.085, 0.2]), [end + 0.1, belt + 0.02, 0.03]]),
    };
  }

  const body = smooth([
    [0.16, sill + 0.03, 0.06],
    [0.03, 0.36, 0.1],
    [0, H * 0.48, 0.08],
    [0.05, long ? belt : deck - 0.02, 0.08 + 0.06 * soft],
    ...(long ? ([[glass, deck + 0.04, 0.1], [roofBack - 0.26, H - 0.1, 0.16]] as P[]) : ([[0.12 + 0.1 * soft, deck + 0.012, 0.12], [glass, deck + 0.02, 0.35 * soft + 0.06]] as P[])),
    [roofBack, H - (long ? 0.035 : 0.06), long ? 0.35 : 0.34 * soft + 0.1],
    [peak, H + 0.005, 0.4],
    [roofFront, H - 0.035, 0.3 * soft + 0.08],
    [cowl, hood + 0.1, 0.14],
    [front + 0.2, hood + 0.035, 0.6],
    [L - 0.2 - 0.1 * soft, lip + 0.08 + 0.03 * m.boxy, 0.12 + 0.2 * soft],
    [L - 0.03, lip - 0.04, 0.05 + 0.1 * soft],
    [L, 0.4, 0.1],
    [L - 0.05, sill + 0.02, 0.06],
  ]);

  // Скло повторює дах із відступом; гострий кут ззаду це фірмовий злам стійки
  const windows = smooth([
    long ? [glass + 0.24, belt + 0.05, 0.05] : [glass + 0.4, belt + 0.075, 0.05],
    long ? [roofBack - 0.02, H - 0.15, 0.1] : [roofBack + 0.08, H - 0.135, 0.2],
    [peak, H - 0.08, 0.35],
    [roofFront - 0.02, H - 0.115, 0.14],
    [cowl - 0.2, belt + 0.02, 0.03],
  ]);
  return { tyre, front, rear, sill, belt, hood, lip, deck, cowl, long, glass, roofBack, roofFront, peak, body, windows };
}

const cache = new WeakMap<CarModel, ReturnType<typeof build>>();
function geometry(m: CarModel) {
  let shape = cache.get(m);
  if (!shape) cache.set(m, (shape = build(m)));
  return shape;
}

function stroke(g: G, color: string, width: number, points: [number, number][]) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

function ring(g: G, x: number, y: number, r: number, color: string, width = 0.018, from = 0, to = 7) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.arc(x, y, r, from, to);
  g.stroke();
}

function dot(g: G, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

/** Фара в місцевих координатах: 0 це передній край, x назад від'ємний, y від середини. */
function headlamp(g: G, kind: Lamp, nose: number, y: number) {
  const white = "#f4f9ff";
  const warm = "#ffe2ad";
  const size: Record<Lamp, [number, number]> = {
    round: [0.36, 0.17], twin: [0.4, 0.14], angel: [0.5, 0.15], hook: [0.52, 0.115], led: [0.54, 0.15], matrix: [0.56, 0.12],
    lines: [0.58, 0.11], hidden: [0.5, 0.1], eye: [0.27, 0.25], supra: [0.56, 0.12], triple: [0.56, 0.17], popup: [0.3, 0.07], wedge: [0.56, 0.13], plain: [0.5, 0.16], oval: [0.46, 0.2],
  };
  const [w, h] = size[kind];
  const boxy = kind === "round" || kind === "twin" || kind === "popup";
  if (kind === "eye") {
    // Одне велике кругле око: MINI, 911, перші Golf
    g.save();
    g.translate(nose - 0.13, y + 0.015);
    g.scale(0.82, 1);
    dot(g, 0, 0, 0.115, "#10141b");
    g.shadowBlur = 14;
    g.shadowColor = white;
    ring(g, 0, 0, 0.088, white, 0.016);
    dot(g, 0, 0, 0.045, white);
    g.shadowBlur = 0;
    ring(g, 0, 0, 0.115, "#c3cad4", 0.016);
    return g.restore();
  }
  if (kind === "oval") {
    // Lanos: велика скляна крапля, що лягає на крило
    g.save();
    g.translate(nose - 0.2, y + 0.005);
    g.rotate(-0.3);
    g.beginPath();
    g.ellipse(0, 0, 0.225, 0.088, 0, 0, 7);
    g.fillStyle = "#8d98a8";
    g.fill();
    g.strokeStyle = "#e3e9f2";
    g.lineWidth = 0.012;
    g.stroke();
    g.shadowBlur = 14;
    g.shadowColor = warm;
    dot(g, 0.06, 0, 0.056, warm);
    g.shadowBlur = 0;
    dot(g, -0.13, 0.005, 0.034, "#ff9a2b");
    return g.restore();
  }
  g.save();
  g.translate(nose, y);
  g.rotate(boxy ? -0.03 : -0.2);

  // Темний корпус зі скошеним заднім кутом
  const housing = smooth(
    boxy
      ? [[-w, -h / 2, 0.02], [-w, h / 2, 0.02], [0, h / 2, 0.03], [0.01, -h / 2, 0.03]]
      : [[-w, h * 0.42, 0.05], [-w * 0.45, h * 0.55, 0.12], [0, h * 0.3, 0.05], [0.01, -h / 2, 0.04], [-w * 0.6, -h * 0.4, 0.12]],
  );
  g.fillStyle = "#0a0d13";
  g.fill(housing);
  g.strokeStyle = "rgb(255 255 255 / 0.22)";
  g.lineWidth = 0.01;
  g.stroke(housing);
  g.shadowBlur = 14;
  g.lineCap = "round";
  const light = (color: string) => (g.shadowColor = color);

  if (kind === "round" || kind === "twin" || kind === "angel") {
    // BMW: дві круглі оптики, з дев'яностих «ангельські очі»
    const color = kind === "angel" ? white : warm;
    light(color);
    for (const cx of [-0.1, kind === "angel" ? -0.25 : -0.26]) {
      const r = h * (kind === "angel" ? 0.35 : 0.4);
      const cy = kind === "angel" ? (cx + 0.1) * -0.04 : 0;
      dot(g, cx, cy, r * 0.5, color);
      ring(g, cx, cy, r, color, kind === "angel" ? 0.022 : 0.012);
    }
    if (kind !== "angel") return g.restore();
    light("#ff9a2b");
    stroke(g, "#ff9a2b", 0.018, [[-w + 0.07, h * 0.28], [-w + 0.15, h * 0.12]]);
  } else if (kind === "hook") {
    // Нові BMW: два гачки й синя лазерна риска
    light(white);
    for (const cx of [-0.05, -0.25]) stroke(g, white, 0.024, [[cx, h * 0.12], [cx - 0.02, -h * 0.3], [cx - 0.14, -h * 0.22 ]]);
    light("#3f8cff");
    stroke(g, "#4d9aff", 0.016, [[-0.12, h * 0.12], [-0.19, h * 0.16]]);
    dot(g, -0.4, h * 0.08, 0.018, white);
  } else if (kind === "led") {
    // Audi 2008-2015: хвиля з окремих діодів під лінзою
    light(white);
    for (let k = 0; k < 10; k++) dot(g, -0.03 - k * 0.047, -h * 0.3 + (k / 10) ** 2 * h * 0.6, 0.013, white);
    dot(g, -0.17, h * 0.12, h * 0.22, "#dcebff");
    ring(g, -0.17, h * 0.12, h * 0.3, "#8fa3bd", 0.01);
  } else if (kind === "matrix") {
    // Audi Matrix: ряд вертикальних сегментів
    light(white);
    stroke(g, white, 0.018, [[-0.02, h * 0.16], [-w * 0.86, h * 0.36]]);
    for (let k = 0; k < 7; k++) stroke(g, white, 0.02, [[-0.05 - k * 0.058, h * 0.08], [-0.06 - k * 0.058, -h * (0.32 - k * 0.025)]]);
  } else if (kind === "lines") {
    // Arteon: три лінії, що йдуть із решітки
    light(white);
    for (const k of [-1, 0, 1]) stroke(g, white, 0.016, [[0, k * h * 0.26], [-w * (0.72 - k * 0.08), k * h * 0.2 + 0.016]]);
  } else if (kind === "triple") {
    // Supra A80: три круглі лампи під одним склом
    light(white);
    [-0.1, -0.25, -0.38].forEach((cx, k) => {
      dot(g, cx, 0.01, h * (0.24 - k * 0.04), k === 2 ? "#ffb35c" : white);
      ring(g, cx, 0.01, h * (0.35 - k * 0.05), "#cfd8e6", 0.012);
    });
  } else if (kind === "supra") {
    // GR Supra: шість лінз і дуга
    light(white);
    for (let k = 0; k < 6; k++) dot(g, -0.06 - k * 0.07, h * 0.08, 0.02, white);
    stroke(g, white, 0.02, [[0, -h * 0.3], [-w * 0.55, -h * 0.24], [-w * 0.85, h * 0.2]]);
  } else if (kind === "hidden") {
    // Фари сховані за суцільною решіткою
    g.shadowBlur = 0;
    stroke(g, "#aeb6c2", 0.014, [[-w + 0.04, h * 0.42], [0, h * 0.28]]);
  } else if (kind === "popup") {
    light(warm);
    stroke(g, "#ff9a2b", 0.035, [[-0.03, 0], [-w + 0.04, 0]]);
  } else {
    light(white);
    dot(g, -0.17, 0, h * 0.27, white);
    ring(g, -0.17, 0, h * 0.36, "#9fb0c8", 0.012);
    if (kind === "wedge") stroke(g, white, 0.022, [[-0.02, -h * 0.2], [-0.07, -h * 0.4], [-w * 0.6, -h * 0.26], [-w * 0.84, h * 0.2]]);
    else dot(g, -0.33, 0.01, h * 0.2, "#ffc58a");
  }
  g.restore();
}

function taillamp(g: G, kind: Tail, y: number, braking: boolean) {
  const red = braking ? "#ff4a45" : "#e01822";
  g.save();
  g.translate(0.02, y);
  g.lineCap = "round";
  if (kind === "drop") {
    // Овальний ліхтар Lanos
    g.shadowColor = "#ff1d25";
    g.shadowBlur = braking ? 42 : 12;
    g.fillStyle = red;
    g.beginPath();
    g.ellipse(0.12, -0.02, 0.14, 0.068, 0.2, 0, 7);
    g.fill();
    g.shadowBlur = 0;
    dot(g, 0.17, -0.01, 0.03, "#ff9a2b");
    return g.restore();
  }
  const housing = smooth([[0.01, -0.07, 0.03], [0, 0.07, 0.03], [0.36, 0.075, 0.06], [0.3, -0.04, 0.05]]);
  g.fillStyle = "#4b0a10";
  g.fill(housing);
  g.shadowColor = "#ff1d25";
  g.shadowBlur = braking ? 42 : 14;
  if (kind === "l") stroke(g, red, 0.034, [[0.05, -0.045], [0.06, 0.035], [0.3, 0.045]]);
  else if (kind === "bar") {
    stroke(g, red, 0.022, [[0.02, 0.048], [0.33, 0.052]]);
    for (let k = 0; k < 6; k++) stroke(g, red, 0.022, [[0.04 + k * 0.045, 0.015], [0.05 + k * 0.045, -0.035 + k * 0.004]]);
  } else if (kind === "rounds") for (const cx of [0.07, 0.2]) dot(g, cx, 0.003, 0.045, red);
  else if (kind === "hook") stroke(g, red, 0.026, [[0.3, 0.035], [0.05, 0.045], [0.04, -0.04], [0.2, -0.03]]);
  else {
    g.fillStyle = red;
    g.fillRect(0.02, -0.045, 0.16, 0.1);
    g.shadowBlur = 0;
    g.fillStyle = "#ff9a2b";
    g.fillRect(0.2, -0.03, 0.09, 0.08);
  }
  if (braking) {
    g.globalAlpha = 0.5;
    g.fillStyle = red;
    g.fill(housing);
  }
  g.restore();
}

function spokes(g: G, rim: Rim, r: number) {
  const ray = (angle: number, width: number, from = 0.16, to = 0.95, lean = 0) => {
    g.lineWidth = width * r;
    g.beginPath();
    g.moveTo(Math.cos(angle) * r * from, Math.sin(angle) * r * from);
    g.lineTo(Math.cos(angle + lean) * r * to, Math.sin(angle + lean) * r * to);
    g.stroke();
  };
  const each = (n: number, draw: (a: number) => void) => {
    for (let k = 0; k < n; k++) draw((k * 2 * Math.PI) / n);
  };
  if (rim === "star") each(5, (a) => ray(a, 0.24));
  else if (rim === "double") each(5, (a) => [-0.17, 0.17].forEach((d) => ray(a + d, 0.1, 0.2, 0.96, d * 0.25)));
  else if (rim === "multi") each(10, (a) => ray(a, 0.1));
  else if (rim === "y")
    each(5, (a) => {
      ray(a, 0.15, 0.1, 0.5);
      for (const d of [-0.26, 0.26]) {
        g.lineWidth = r * 0.1;
        g.beginPath();
        g.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
        g.lineTo(Math.cos(a + d) * r * 0.95, Math.sin(a + d) * r * 0.95);
        g.stroke();
      }
    });
  else if (rim === "blade") each(7, (a) => ray(a, 0.16, 0.14, 0.95, 0.42));
  else if (rim === "six") each(6, (a) => ray(a, 0.2, 0.12, 0.96));
  else if (rim === "deep") {
    each(5, (a) => ray(a, 0.2, 0.1, 0.66));
    ring(g, 0, 0, r * 0.7, g.strokeStyle as string, r * 0.07);
    ring(g, 0, 0, r * 0.84, "rgb(225 231 240 / 0.75)", r * 0.2);
  } else if (rim === "snow")
    each(6, (a) => {
      ray(a, 0.11, 0.1, 0.95);
      for (const from of [0.42, 0.68]) for (const d of [-0.34, 0.34]) ray(a, 0.06, from, from + 0.24, d);
    });
  else if (rim === "vortex") each(16, (a) => ray(a, 0.085, 0.16, 0.95, 0.6));
  else if (rim === "fan") {
    // Турбофан вісімдесятих: суцільний диск із вузькими прорізами
    dot(g, 0, 0, r * 0.94, g.strokeStyle as string);
    g.strokeStyle = "#0a0b0e";
    each(20, (a) => ray(a, 0.05, 0.56, 0.86, 0.12));
  } else if (rim === "steel") {
    dot(g, 0, 0, r * 0.94, g.strokeStyle as string);
    each(10, (a) => dot(g, Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, r * 0.1, "#0a0b0e"));
    ring(g, 0, 0, r * 0.45, "rgb(0 0 0 / 0.35)", r * 0.05);
  } else if (rim === "mesh") each(12, (a) => [-0.26, 0.26].forEach((d) => ray(a, 0.045, 0.2, 0.93, d)));
  else {
    // Tesla Aero: майже суцільний ковпак із прорізами
    each(10, (a) => ray(a, 0.36, 0.3, 0.9, 0.1));
  }
}

const RIM_COLORS: Record<Rim, string> = { mesh: "#d8b25a", star: "#d9dde4", double: "#c6ccd6", multi: "#aeb6c2", y: "#8f98a6", blade: "#b9c1cd", aero: "#59606c", six: "#c9a15a", deep: "#2a2d34", snow: "#dfe4ea", vortex: "#9aa3b0", fan: "#e4e8ee", steel: "#4a505b" };

export function drawWheel(g: G, at: number, r: number, rim: Rim, pose: Pose, tint?: string, share = 0.8) {
  const disc = r * share;
  g.save();
  g.translate(at, r);
  const rubber = g.createRadialGradient(0, 0, disc, 0, 0, r);
  rubber.addColorStop(0, "#0a0b0e");
  rubber.addColorStop(0.6, "#24262d");
  rubber.addColorStop(1, "#0c0d11");
  dot(g, 0, 0, r, "#0c0d11");
  g.fillStyle = rubber;
  g.fill();
  dot(g, 0, 0, disc, "#07080b");
  // Гальмо не крутиться разом з диском, на гальмуванні диск розжарюється
  dot(g, 0, 0, disc * 0.72, pose.braking && pose.kmh > 60 ? "#8a4632" : "#565c66");
  dot(g, 0, 0, disc * 0.34, "#22252c");
  ring(g, 0, 0, disc * 0.62, pose.caliper, disc * 0.24, 2.5, 3.8);

  const color = tint ?? RIM_COLORS[rim];
  const turn = -pose.x / r;
  // Що швидше, то довший слід спиць: інакше на екрані диск наче крутиться назад
  const blur = Math.min(1, pose.kmh / 130);
  const copies = 1 + Math.round(blur * 5);
  g.strokeStyle = color;
  g.lineCap = "butt";
  for (let k = 0; k < copies; k++) {
    g.save();
    g.rotate(turn + (k * 0.5 * blur) / copies);
    g.globalAlpha = copies === 1 ? 1 : 1.35 / copies;
    spokes(g, rim, disc);
    g.restore();
  }
  ring(g, 0, 0, disc * 0.96, color, disc * 0.07);
  ring(g, 0, 0, disc * 0.96, "rgb(255 255 255 / 0.65)", disc * 0.025, 0.7, 2.3);
  dot(g, 0, 0, disc * 0.15, color);
  dot(g, 0, 0, disc * 0.08, "#14161b");
  g.restore();
}

/** Світло під авто, тінь, промінь фар і вогонь: спільне для намальованих кузовів і кузовів з фото. */
export function drawGround(g: G, length: number, pose: Pose) {
  g.save();
  g.shadowColor = pose.glow;
  g.shadowBlur = 34;
  g.globalAlpha = 0.55;
  g.fillStyle = pose.glow;
  g.beginPath();
  g.ellipse(length / 2, 0.03, length * 0.45, 0.05, 0, 0, 7);
  g.fill();
  g.restore();
  g.fillStyle = "rgb(3 4 7 / 0.85)";
  g.beginPath();
  g.ellipse(length / 2, 0.045, length * 0.47, 0.06, 0, 0, 7);
  g.fill();
}

export function drawBeam(g: G, length: number, lamp: number, pose: Pose, [px, py] = [0.06, 0.27]) {
  const beam = g.createLinearGradient(length, 0, length + 8, 0);
  beam.addColorStop(0, "rgb(226 238 255 / 0.2)");
  beam.addColorStop(1, "rgb(226 238 255 / 0)");
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(length - 0.03, lamp + 0.03);
  g.lineTo(length + 8, 0.75);
  g.lineTo(length + 8, -0.3);
  g.lineTo(length - 0.03, lamp - 0.05);
  g.fill();
  if (!pose.flame) return;
  g.save();
  g.shadowBlur = 24;
  g.shadowColor = pose.nitro ? "#2f8bff" : "#ff7a1c";
  for (const [color, length, h] of pose.nitro ? ([["#1f6bff", 0.34, 0.085], ["#6fc3ff", 0.22, 0.055], ["#ffffff", 0.12, 0.03]] as const) : ([["#ff7a1c", 0.34, 0.075], ["#ffd27a", 0.2, 0.045], ["#cfe3ff", 0.1, 0.028]] as const)) {
    const w = length * (pose.fire ?? 1);
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(px - w, py, w, h, 0, 0, 7);
    g.fill();
  }
  g.restore();
}

type Sprite = { canvas: HTMLCanvasElement; pad: number };
const sprites = new Map<string, Sprite>();
const ids = new WeakMap<CarModel, number>();
let nextId = 0;

/** Кузов без коліс малюється раз на окреме полотно: світіння фар надто дороге для кожного кадру. */
function bodySprite(m: CarModel, pose: Pose): Sprite {
  if (!ids.has(m)) ids.set(m, nextId++);
  const res = pose.res ?? 200;
  const key = `${ids.get(m)} ${pose.paint} ${pose.braking} ${res}`;
  let sprite = sprites.get(key);
  if (sprite) return sprite;
  // Старі заготовки не потрібні: на екрані щонайбільше чотири авто
  if (sprites.size > 24) sprites.clear();
  const pad = 0.6;
  const canvas = canvases.create(Math.ceil((m.length + pad * 2) * res), Math.ceil((m.height + pad * 2) * res));
  const g = canvas.getContext("2d")!;
  g.setTransform(res, 0, 0, -res, pad * res, canvas.height - pad * res);
  paintBody(g, m, pose);
  sprite = { canvas, pad };
  sprites.set(key, sprite);
  return sprite;
}

/** Скло з салоном за ним: що густіша плівка, то менше видно. */
function glassware(g: G, m: CarModel, s: ReturnType<typeof build>) {
  const H = m.height;
  const fill = (stops: string[]) => {
    const tone = g.createLinearGradient(s.glass, H, s.cowl, s.belt);
    stops.forEach((c, k) => tone.addColorStop(k / (stops.length - 1), c));
    g.fillStyle = tone;
    g.fill(s.windows);
  };
  if (m.tint === "mirror") return fill(["#dfe8f2", "#7d8da1", "#f2f6fb", "#5f6e82", "#b9c7d6"]);
  if (m.tint === "flip") return fill(["#5a1fc0", "#1c49d8", "#0aa39a", "#6a2be0"]);
  fill(["#46566b", "#2a3543", "#5b6e85", "#2c3746"]);
  g.save();
  g.clip(s.windows);
  g.fillStyle = "#0c0f15";
  // Спинки з підголівниками й кермо
  for (const x of m.doors === 4 ? [s.rear + 0.62, s.rear + 1.42] : [s.rear + 1.1]) {
    g.fill(smooth([[x, s.belt - 0.1, 0.02], [x - 0.12, s.belt + 0.13, 0.06], [x + 0.06, s.belt + 0.15, 0.06], [x + 0.2, s.belt - 0.1, 0.02]]));
    g.fill(smooth([[x - 0.14, s.belt + 0.16, 0.03], [x - 0.16, s.belt + 0.27, 0.04], [x - 0.05, s.belt + 0.28, 0.04], [x - 0.03, s.belt + 0.16, 0.03]]));
  }
  stroke(g, "#0c0f15", 0.03, [[s.cowl - 0.72, s.belt - 0.05], [s.cowl - 0.82, s.belt + 0.13]]);
  g.restore();
  if (m.tint) {
    g.fillStyle = `rgb(5 7 11 / ${m.tint})`;
    g.fill(s.windows);
  }
}

function vinyl(g: G, kind: NonNullable<CarModel["vinyl"]>, color: string | undefined, rear: number, front: number, sill: number, belt: number, L: number) {
  const mid = (rear + front) / 2;
  const poly = (points: [number, number][]) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  };
  if (kind === "number") {
    dot(g, mid, (sill + belt) / 2 + 0.06, 0.25, color ?? "#f2f4f8");
    g.save();
    g.translate(mid, (sill + belt) / 2 - 0.02);
    g.scale(0.01, -0.01);
    g.fillStyle = color === "#08090c" ? "#f2f4f8" : "#08090c";
    g.font = "800 23px system-ui, Manrope, sans-serif";
    g.textAlign = "center";
    g.fillText("402", 0, 0);
    g.restore();
  } else if (kind === "flames") {
    for (const [tone, k] of [[color ?? "#ff5a1f", 1], ["#ffc53d", 0.62]] as const) {
      g.fillStyle = tone;
      const y = (v: number) => sill + 0.3 + (v - 0.3) * k;
      const x = (v: number) => L - v * k;
      g.beginPath();
      g.moveTo(L + 0.1, y(0));
      g.lineTo(L + 0.1, y(0.62));
      // Язики тягнуться від носа до задніх дверей
      for (const [tip, high, low, back] of [[2.5, 0.56, 0.42, 1.2], [3.1, 0.36, 0.26, 1.35], [2.3, 0.12, 0.02, 0.9]]) {
        g.quadraticCurveTo(x(back), y(high + 0.1), x(tip), y(high));
        g.quadraticCurveTo(x(back + 0.5), y(low + 0.02), x(back), y(low));
      }
      g.fill();
    }
  } else if (kind === "bolt") {
    g.fillStyle = color ?? "#ffd21f";
    const y = sill + 0.2;
    poly([[L - 0.75, y + 0.42], [mid - 0.1, y + 0.2], [mid + 0.12, y + 0.17], [rear - 0.2, y - 0.02], [mid - 0.3, y + 0.3], [mid - 0.5, y + 0.33], [L - 1.1, y + 0.5]]);
  } else if (kind === "checker") {
    g.fillStyle = color ?? "#f2f4f8";
    const a = 0.11;
    for (let i = 0; i < 22; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0 && i * 0.2 < 4.4 - j * 0.3) g.fillRect(i * a - 0.05, sill + 0.1 + j * a, a, a);
  } else {
    g.fillStyle = color ?? "#f2f4f8";
    for (let k = 0; k < 4; k++) {
      const x = mid - 0.55 + k * 0.24;
      poly([[x + 0.34, belt + 0.02], [x + 0.2, belt - 0.22], [x - 0.12, sill + 0.14], [x + 0.1, belt - 0.2]]);
    }
  }
}

/** Губа, пороги й риски пакета; широкий кузов має ще накладки й гострішу губу. */
function bodyKit(g: G, m: CarModel, paint: string, s: ReturnType<typeof build>) {
  const L = m.length;
  const wide = m.kit === "wide";
  const dark = "#0b0c10";
  const edge = "rgb(255 255 255 / 0.35)";
  const lip = wide ? 0.07 : 0.03;
  stroke(g, dark, wide ? 0.05 : 0.035, [[s.front + 0.4, s.sill + 0.015], [L + lip, s.sill + 0.025]]);
  stroke(g, edge, 0.009, [[s.front + 0.4, s.sill + 0.04], [L + lip, s.sill + 0.05]]);
  stroke(g, wide ? dark : paint, 0.06, [[s.rear + 0.4, s.sill + 0.02], [s.front - 0.4, s.sill + 0.02]]);
  stroke(g, edge, 0.009, [[s.rear + 0.4, s.sill + 0.052], [s.front - 0.4, s.sill + 0.052]]);
  stroke(g, dark, 0.045, [[-0.02, s.sill + 0.03], [s.rear - 0.4, s.sill + 0.015]]);
  if (wide) for (const y of [0.4, 0.49]) stroke(g, dark, 0.022, [[L - 0.36, y + 0.05], [L - 0.03, y]]);
  m.badge?.forEach((tone, k) => {
    const x = s.front - 0.57 + k * 0.05;
    stroke(g, tone, 0.034, [[x, s.belt - 0.24], [x - 0.035, s.belt - 0.32]]);
  });
}

function exhaust(g: G, kind: NonNullable<CarModel["exhaust"]>, sill: number, rear: number) {
  const pipe = (x: number, y: number, length: number, r: number, color = "#cfd5de") => {
    stroke(g, color, r * 2, [[x, y], [x + length, y]]);
    stroke(g, "rgb(255 255 255 / 0.6)", r * 0.4, [[x, y + r * 0.45], [x + length, y + r * 0.45]]);
    stroke(g, "#0a0b0e", r * 1.3, [[x - 0.004, y], [x + 0.018, y]]);
  };
  const y = sill + 0.06;
  if (kind === "can") pipe(-0.09, y, 0.36, 0.062);
  else if (kind === "dual") [y - 0.025, y + 0.055].forEach((v) => pipe(-0.05, v, 0.24, 0.034));
  else if (kind === "titan") {
    pipe(-0.1, y, 0.36, 0.055, "#b9b2c4");
    // Кольори перегріву
    ["#2f6bff", "#8a3fe0", "#d98a2b"].forEach((c, k) => stroke(g, c, 0.11, [[-0.08 + k * 0.045, y], [-0.035 + k * 0.045, y]]));
  } else if (kind === "side") [0, 0.13].forEach((d) => pipe(rear + 0.5 + d, sill - 0.01, 0.2, 0.04));
  else for (const d of [0, 0.12]) {
    stroke(g, "#cfd5de", 0.055, [[0.2 - d, y], [-0.02 - d, y + 0.05], [-0.2 - d * 0.6, 1.18 - d * 1.2]]);
    stroke(g, "rgb(255 255 255 / 0.6)", 0.012, [[-0.02 - d, y + 0.06], [-0.195 - d * 0.6, 1.18 - d * 1.2]]);
  }
}

function paintBody(g: G, m: CarModel, pose: Pose) {
  const s = geometry(m);
  const { length: L, height: H } = m;

  if (m.wing) {
    if (s.long) {
      // У хетчбека спойлер продовжує дах
      const top = H * 0.93;
      stroke(g, pose.paint, 0.06, [[0.5, top], [0.1, top + 0.03]]);
      stroke(g, "rgb(255 255 255 / 0.3)", 0.012, [[0.5, top + 0.03], [0.1, top + 0.06]]);
    } else {
    // У M3 E30 низька полиця, в інших висока дуга
    const top = s.deck + (m.lamp === "round" ? 0.09 : 0.2);
    for (const x of [0.16, 0.34]) stroke(g, pose.paint, 0.045, [[x, s.deck - 0.07], [x - 0.02, top]]);
    stroke(g, pose.paint, 0.055, [[0.04, top + 0.02], [0.42, top]]);
    stroke(g, "rgb(255 255 255 / 0.35)", 0.012, [[0.04, top + 0.05], [0.42, top + 0.03]]);
    }
  }
  if (m.blower) {
    const hood = s.hood + 0.08;
    g.fillStyle = "#99a1ad";
    g.fillRect(s.front - 0.42, hood, 0.42, 0.16);
    for (let k = 0; k < 5; k++) stroke(g, "#4d545f", 0.014, [[s.front - 0.37 + k * 0.08, hood + 0.02], [s.front - 0.37 + k * 0.08, hood + 0.14]]);
    g.fillStyle = "#20242b";
    g.fillRect(s.front - 0.36, hood + 0.16, 0.34, 0.1);
    stroke(g, "#dfe4ea", 0.02, [[s.front - 0.02, hood + 0.17], [s.front - 0.02, hood + 0.26]]);
  }

  g.fillStyle = pose.paint;
  g.fill(s.body);
  g.save();
  g.clip(s.body);
  if (m.roof) {
    g.fillStyle = m.roof;
    g.fillRect(s.glass - 0.02, s.long ? s.belt + 0.03 : s.deck + 0.035, s.cowl - s.glass - 0.2, H);
  }
  if (m.stripe) {
    g.fillStyle = m.stripe;
    g.fillRect(-0.1, s.sill + 0.12, L + 0.2, 0.075);
    g.fillRect(-0.1, s.sill + 0.215, L + 0.2, 0.02);
  }
  if (m.finish === "flip" || m.finish === "pearl") {
    const flip = g.createLinearGradient(0, s.sill, L, H);
    const tones = m.finish === "flip" ? ["#7a1fe0", "#2146ff", "#00b6a8", "#8adf3a", "#e0a020"] : ["#ffffff", "#ffc9ec", "#c9e4ff", "#ffffff", "#d9c9ff"];
    tones.forEach((tone, k) => flip.addColorStop(k / (tones.length - 1), tone));
    g.globalAlpha = m.finish === "flip" ? 0.62 : 0.24;
    g.fillStyle = flip;
    g.fillRect(-0.1, 0, L + 0.2, H + 0.1);
    g.globalAlpha = 1;
  }
  if (m.vinyl) vinyl(g, m.vinyl, m.stripe, s.rear, s.front, s.sill, s.belt, L);
  // Металік: небо на плечах, темний горизонт посередині, відблиск асфальту внизу
  const metal = g.createLinearGradient(0, H, 0, s.sill);
  const shine: [number, string][] =
    m.finish === "matte" ? [[0, "255 255 255 / 0.1"], [0.45, "255 255 255 / 0.05"], [0.75, "0 0 0 / 0.14"], [1, "0 0 0 / 0.6"]]
    : m.finish === "chrome" ? [[0, "255 255 255 / 0.9"], [0.2, "255 255 255 / 0.35"], [0.36, "255 255 255 / 0.85"], [0.5, "255 255 255 / 0.6"], [0.54, "0 0 0 / 0.75"], [0.64, "0 0 0 / 0.3"], [0.78, "255 255 255 / 0.65"], [1, "0 0 0 / 0.6"]]
    : [[0, "255 255 255 / 0.3"], [0.14, "255 255 255 / 0.04"], [0.4, "255 255 255 / 0.12"], [0.46, "255 255 255 / 0.03"], [0.58, "0 0 0 / 0.38"], [0.74, "255 255 255 / 0.05"], [1, "0 0 0 / 0.72"]];
  for (const [at, tone] of shine) metal.addColorStop(at, `rgb(${tone})`);
  g.fillStyle = metal;
  g.fillRect(-0.1, 0, L + 0.2, H + 0.1);
  // Юбка, бампери
  g.fillStyle = "#0b0c10";
  g.fillRect(s.rear, s.sill, s.front - s.rear, 0.07);
  g.fillRect(L - 0.34, s.sill, 0.4, 0.09);
  g.fillRect(-0.05, s.sill, 0.42, 0.11);
  g.fillStyle = "#07080b";
  g.fillRect(L - 0.13, 0.31, 0.2, 0.11);
  if (m.kit) {
    // Більші отвори в бампері й темний дифузор
    g.fillRect(L - 0.22, 0.28, 0.3, 0.17);
    g.fillRect(-0.05, s.sill, 0.3, 0.17);
  }
  g.restore();
  if (m.kit) bodyKit(g, m, pose.paint, s);

  // Плечова лінія з тінню під нею
  const shoulder = s.belt - 0.09;
  stroke(g, "rgb(255 255 255 / 0.3)", 0.011, [[0.3, shoulder + 0.015], [s.front - 0.35, shoulder - 0.015], [L - 0.5, s.lip + 0.05]]);
  stroke(g, "rgb(0 0 0 / 0.35)", 0.014, [[0.3, shoulder], [s.front - 0.35, shoulder - 0.03], [L - 0.5, s.lip + 0.035]]);

  glassware(g, m, s);
  g.strokeStyle = m.lamp === "lines" || m.lamp === "plain" ? "#c9d0da" : "#05070a";
  g.lineWidth = 0.018;
  g.stroke(s.windows);

  // Стійки й шви дверей
  const pillar = m.doors === 2 ? s.rear + 1.05 : (s.rear + s.front) / 2 - 0.12;
  g.save();
  g.clip(s.windows);
  stroke(g, "#06080c", 0.07, [[pillar, s.belt], [pillar - 0.05, H]]);
  // Вузька кватирка в задніх дверях седана
  if (m.doors === 4 && m.shape === "sedan") stroke(g, "#06080c", 0.03, [[s.rear + 0.5, s.belt], [s.rear + 0.46, H]]);
  if (s.long || (m.doors === 4 && m.shape === "fastback")) stroke(g, "#06080c", 0.06, [[s.rear + 0.22, s.belt], [s.rear + 0.06, H]]);
  g.restore();
  const seam = "rgb(0 0 0 / 0.55)";
  const hinge = s.front - 0.5;
  stroke(g, seam, 0.012, [[pillar, s.belt], [pillar + 0.01, s.sill + 0.1], [hinge, s.sill + 0.1], [hinge + 0.06, s.belt - 0.1], [s.cowl - 0.2, s.belt + 0.02]]);
  if (m.doors === 4) stroke(g, seam, 0.012, [[pillar, s.sill + 0.1], [s.rear + 0.5, s.sill + 0.1], [s.rear + 0.3, 0.72], [s.rear + 0.34, s.belt]]);
  for (const x of m.doors === 4 ? [pillar + 0.1, s.rear + 0.42] : [pillar + 0.1]) {
    stroke(g, "rgb(0 0 0 / 0.5)", 0.034, [[x, shoulder - 0.055], [x + 0.18, shoulder - 0.055]]);
    stroke(g, "rgb(255 255 255 / 0.4)", 0.016, [[x, shoulder - 0.045], [x + 0.18, shoulder - 0.045]]);
  }
  // Дзеркало
  g.fillStyle = pose.paint;
  g.fill(smooth([[s.cowl - 0.42, s.belt + 0.03, 0.03], [s.cowl - 0.43, s.belt + 0.14, 0.05], [s.cowl - 0.24, s.belt + 0.11, 0.05], [s.cowl - 0.22, s.belt + 0.03, 0.03]]));
  stroke(g, "rgb(255 255 255 / 0.4)", 0.012, [[s.cowl - 0.4, s.belt + 0.125], [s.cowl - 0.28, s.belt + 0.11]]);

  // Світлий контур даху відділяє темне авто від ночі
  g.strokeStyle = "rgb(214 226 246 / 0.4)";
  g.lineWidth = 0.014;
  g.stroke(s.body);

  if (m.grille) {
    // Збоку від решітки видно лише край рамки
    const [from, to, depth] = { kidney: [s.lip - 0.12, s.lip - 0.005, 0.035], tall: [0.36, s.lip, 0.045], frame: [0.34, s.lip - 0.02, 0.03] }[m.grille];
    g.fillStyle = "#050609";
    g.fill(smooth([[L - depth, from, 0.02], [L - depth - 0.02, to, 0.02], [L - 0.012, to - 0.01, 0.02], [L + 0.006, from, 0.02]]));
    stroke(g, m.grille === "tall" ? "#2b3038" : "#cdd4de", 0.012, [[L - depth, from], [L - depth - 0.02, to]]);
  }
  headlamp(g, m.lamp, L - 0.045, s.lip - 0.005);
  taillamp(g, m.tail, (s.long ? s.belt : s.deck) - 0.13, pose.braking);
  if (m.exhaust && !m.electric) exhaust(g, m.exhaust, s.sill, s.rear);
  else if (!m.electric) {
    // Дифузор і патрубки
    for (const k of [0, 1, 2]) stroke(g, "#23262e", 0.014, [[0.12 + k * 0.07, s.sill + 0.03], [0.09 + k * 0.07, s.sill + 0.1]]);
    for (const y of m.wide ? [s.sill + 0.06, s.sill + 0.11] : [s.sill + 0.08]) {
      stroke(g, "#c4cad4", m.wide ? 0.042 : 0.055, [[0.03, y], [0.16, y]]);
      stroke(g, "#12141a", m.wide ? 0.022 : 0.03, [[0.025, y], [0.045, y]]);
    }
  }
}

export function drawModel(g: G, m: CarModel, pose: Pose) {
  const s = geometry(m);
  const { length: L, height: H } = m;
  drawGround(g, L, pose);

  g.save();
  // На розгоні авто присідає назад, на гальмуванні клює носом
  const pitch = pose.braking && pose.kmh > 1 ? -0.011 : pose.kmh > 1 || pose.slip ? 0.009 : 0;
  g.translate(L / 2, 0.3 - (pose.low ?? 0));
  g.rotate(pitch);
  g.translate(-L / 2, -0.3);
  const { canvas, pad } = bodySprite(m, pose);
  const res = pose.res ?? 200;
  g.save();
  g.scale(1, -1);
  g.imageSmoothingQuality = "high";
  g.drawImage(canvas, -pad, pad - canvas.height / res, canvas.width / res, canvas.height / res);
  g.restore();

  // Світло вуличного ліхтаря (кожні 20 м) пробігає кузовом
  const lamp = (Math.floor(pose.x / 20) + 1) * 20 - pose.x;
  if (lamp < L + 1) {
    g.save();
    g.clip(s.body);
    const flash = g.createLinearGradient(lamp - 0.9, 0, lamp + 0.9, 0);
    flash.addColorStop(0, "rgb(255 214 160 / 0)");
    flash.addColorStop(0.5, "rgb(255 214 160 / 0.3)");
    flash.addColorStop(1, "rgb(255 214 160 / 0)");
    g.fillStyle = flash;
    g.fillRect(lamp - 0.9, 0, 1.8, H + 0.1);
    g.restore();
  }
  g.restore();

  for (const at of [s.rear, s.front]) {
    const spins = pose.drivetrain === "AWD" || (at === s.rear) === (pose.drivetrain !== "FWD");
    const turn = pose.slip && spins ? { ...pose, x: pose.x + pose.slip, kmh: 120 } : pose;
    // Арка опускається разом із кузовом, а колесо завжди того самого розміру
    const arch = s.tyre + 0.045;
    const mid = s.tyre + 0.015 - (pose.low ?? 0);
    g.fillStyle = "#040508";
    g.beginPath();
    g.arc(at, mid, arch, -0.3, Math.PI + 0.3);
    g.fill();
    if (m.wide) ring(g, at, mid, arch + 0.03, m.kit === "wide" || m.finish === "flip" || m.finish === "chrome" ? "#15171c" : pose.paint, 0.05, 0.12, Math.PI - 0.12);
    ring(g, at, mid, arch + (m.wide ? 0.055 : 0.01), `rgb(255 255 255 / ${m.wide ? 0.32 : 0.2})`, 0.014, 0.25, Math.PI - 0.25);
    drawWheel(g, at, s.tyre, m.rim, turn, m.rimColor, m.rimSize);
  }
  drawBeam(g, L, s.lip, pose, m.exhaust === "side" ? [s.rear + 0.62, 0.17] : m.exhaust === "up" ? [-0.24, 1.18] : undefined);
}
