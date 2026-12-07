type Fan = "phone" | "cheer" | "dance" | "beer" | "smoke" | "clock" | "board" | "dj" | "idle";

export interface Person {
  x: number;
  kind: Fan;
  woman: boolean;
  height: number;
  top: string;
  bottom: string;
  hair: string;
  skin: string;
  phase: number;
  /** Майка: руки голі до плеча */
  tank?: boolean;
  bald?: boolean;
  cross?: boolean;
  /** Ширина плечей, 1 звичайна */
  build?: number;
  bottle?: string;
}

const KINDS: Fan[] = ["phone", "dance", "beer", "cheer", "phone", "smoke", "dance", "phone", "cheer", "beer"];
const TOPS = ["#e2483d", "#e9e4da", "#2f6fde", "#f2b632", "#31a37a", "#d94f9a", "#4b4f60", "#8a5cd6"];
const SKIRTS = ["#d7263d", "#1d1f28", "#e86fb0", "#3d5fc4"];
const HAIR = ["#2a1a12", "#d9b26a", "#14110f", "#7a3f1d"];
const SKIN = ["#f0c3a0", "#d99f78", "#a86f4a", "#f3cfb3"];

export const line = (from: number, count: number, seed: number): Person[] =>
  Array.from({ length: count }, (_, i) => {
    const n = i + seed;
    const kind = KINDS[n % KINDS.length];
    const woman = kind === "dance" || n % 7 === 4;
    return {
      x: from + i * 0.78 + ((n * 37) % 10) * 0.025,
      kind,
      woman,
      height: (woman ? 1.66 : 1.78) + ((n * 13) % 7) * 0.015,
      top: TOPS[(n * 5) % TOPS.length],
      bottom: woman ? SKIRTS[n % SKIRTS.length] : ["#2b3550", "#22242d", "#4a4235"][n % 3],
      hair: HAIR[(n * 3) % HAIR.length],
      skin: SKIN[(n * 7) % SKIN.length],
      phase: n * 1.7,
    };
  });

/** Глядачі біля старту, x у метрах траси. */
export const STARTERS = line(-2, 24, 0);

export function limb(g: CanvasRenderingContext2D, color: string, width: number, points: [number, number][]) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

/** hype від 0 до 1: наскільки натовп шаленіє */
function drawPerson(g: CanvasRenderingContext2D, p: Person, time: number, hype: number) {
  const beat = Math.sin(time * 6 + p.phase);
  const slow = Math.sin(time * 0.9 + p.phase);
  const sway = p.kind === "dance" ? beat * 0.05 : slow * 0.015;
  const staff = p.kind === "clock" || p.kind === "board" || p.kind === "dj" || p.kind === "idle" || p.cross;
  const wild = staff ? 0 : hype;
  // Пляшку й цигарку на радощах теж піднімають угору
  const raised = p.kind === "cheer" || p.kind === "dance" || p.kind === "dj" || (wild > 0.5 && p.kind !== "phone");
  const jump = Math.max(0, Math.sin(time * 9 + p.phase)) * 0.16 * wild + (p.kind === "cheer" ? Math.max(0, beat) * 0.08 : 0);
  g.save();
  g.translate(p.x, jump);
  g.scale((p.height / 1.75) * (p.build ?? 1), p.height / 1.75);
  g.lineCap = g.lineJoin = "round";

  // Ноги, далі спідниця або штани
  const leg = p.woman ? p.skin : p.bottom;
  limb(g, leg, p.woman ? 0.085 : 0.13, [[-0.1, 0.06], [-0.08 + sway, 0.48], [-0.06 + sway, 0.88]]);
  limb(g, leg, p.woman ? 0.085 : 0.13, [[0.1, 0.06], [0.09 + sway, 0.48], [0.06 + sway, 0.88]]);
  limb(g, "#f1f1f1", 0.08, [[-0.1, 0.04], [-0.04, 0.04]]);
  limb(g, "#f1f1f1", 0.08, [[0.1, 0.04], [0.16, 0.04]]);
  if (p.woman) {
    g.fillStyle = p.bottom;
    g.beginPath();
    g.moveTo(-0.11 + sway, 0.98);
    g.lineTo(0.11 + sway, 0.98);
    g.lineTo(0.2 + sway * 2, 0.64);
    g.lineTo(-0.2 + sway * 2, 0.64);
    g.fill();
  }
  if (p.woman) limb(g, p.hair, 0.22, [[sway, 1.58], [sway * 0.6, 1.36]]);
  limb(g, p.top, p.woman ? 0.22 : 0.3, [[sway, 1.06], [sway, p.woman ? 1.32 : 1.3]]);

  if (p.tank) {
    // Виріз майки
    limb(g, p.skin, 0.1, [[sway, 1.45], [sway, 1.39]]);
    limb(g, p.skin, 0.07, [[sway - 0.15, 1.37], [sway - 0.12, 1.43]]);
    limb(g, p.skin, 0.07, [[sway + 0.15, 1.37], [sway + 0.12, 1.43]]);
  }
  if (p.cross) {
    limb(g, "#dfe5ee", 0.01, [[sway - 0.07, 1.46], [sway, 1.3], [sway + 0.07, 1.46]]);
    limb(g, "#f4f7fb", 0.022, [[sway, 1.31], [sway, 1.2]]);
    limb(g, "#f4f7fb", 0.022, [[sway - 0.035, 1.275], [sway + 0.035, 1.275]]);
  }

  // Руки: плече, лікоть, кисть
  const arm = (side: 1 | -1, elbow: [number, number], hand: [number, number]) => {
    const shoulder: [number, number] = [side * (p.woman ? 0.12 : 0.17) + sway, 1.36];
    limb(g, p.tank ? p.skin : p.top, p.tank ? 0.105 : 0.09, [shoulder, elbow]);
    limb(g, p.skin, p.tank ? 0.085 : 0.07, [elbow, hand]);
  };
  g.fillStyle = p.skin;
  g.beginPath();
  g.arc(sway, 1.6, 0.115, 0, 7);
  g.fill();
  if (!p.bald) {
    g.fillStyle = p.hair;
    g.beginPath();
    g.arc(sway, 1.625, 0.122, -0.1, Math.PI + 0.1);
    g.fill();
  }

  if (p.kind === "phone") {
    arm(-1, [-0.26, 1.42], [-0.06, 1.72]);
    arm(1, [0.28, 1.42], [0.1, 1.72]);
    g.fillStyle = "#0c0d12";
    g.fillRect(-0.12, 1.7, 0.26, 0.14);
    // Знімають нас, тож видно тильний бік: камери й світлодіод
    g.fillStyle = "#3a3f4b";
    g.fillRect(-0.11, 1.71, 0.24, 0.12);
    g.fillStyle = "#0a0b0f";
    g.fillRect(0.05, 1.75, 0.07, 0.07);
    g.fillStyle = "#7f93b5";
    g.fillRect(0.06, 1.79, 0.02, 0.02);
    g.fillRect(0.09, 1.76, 0.02, 0.02);
    g.fillStyle = "#fff3cf";
    g.fillRect(0.09, 1.795, 0.018, 0.018);
    if (Math.sin(time * 2.3 + p.phase * 5) > 0.985 - wild * 0.12) {
      g.save();
      g.fillStyle = g.shadowColor = "#fff";
      g.shadowBlur = 30;
      g.beginPath();
      g.arc(0.1, 1.8, 0.07, 0, 7);
      g.fill();
      g.restore();
    }
  } else if (p.kind === "clock" || p.kind === "board") {
    // Судді: один із секундоміром, другий записує в планшет
    arm(-1, [-0.27, 1.14], p.kind === "board" ? [-0.06, 1.12] : [-0.15, 0.94]);
    arm(1, [0.28, 1.16], [0.12, p.kind === "board" ? 1.16 + beat * 0.015 : 1.36]);
    if (p.kind === "board") {
      g.fillStyle = "#6b4a2c";
      g.fillRect(-0.14, 1.06, 0.26, 0.2);
      g.fillStyle = "#f5f1e6";
      g.fillRect(-0.12, 1.08, 0.22, 0.15);
    } else {
      g.fillStyle = "#f5c542";
      g.beginPath();
      g.arc(0.12, 1.4, 0.06, 0, 7);
      g.fill();
      limb(g, "#111", 0.012, [[0.12, 1.4], [0.12 + Math.cos(time * 5) * 0.04, 1.4 + Math.sin(time * 5) * 0.04]]);
    }
  } else if (p.kind === "idle") {
    arm(-1, [-0.27, 1.14], [-0.12, 1.0]);
    arm(1, [0.27, 1.14], [0.12, 1.0]);
  } else if (raised) {
    const wave = beat * 0.08;
    arm(-1, [-0.32, 1.55], [-0.26 + wave, 1.88]);
    arm(1, [0.32, 1.55], [0.26 + wave, 1.88]);
  } else {
    // Одна рука в кишені, друга час від часу підносить пляшку чи цигарку до рота
    const up = Math.max(0, Math.min(1, slow * 3 - 1));
    const hand: [number, number] = [0.26 - up * 0.14, 1.14 + up * 0.4];
    arm(-1, [-0.27, 1.14], [-0.15, 0.94]);
    arm(1, [0.3, 1.14 + up * 0.1], hand);
    if (p.kind === "beer") {
      g.save();
      g.translate(...hand);
      g.rotate(up * 1.1);
      g.fillStyle = p.bottle ?? "#3f8f3a";
      g.fillRect(-0.035, -0.06, 0.07, 0.17);
      g.fillRect(-0.015, 0.11, 0.03, 0.08);
      g.fillStyle = "#f3e7b5";
      g.fillRect(-0.035, -0.01, 0.07, 0.06);
      g.restore();
    } else {
      limb(g, "#fff", 0.025, [hand, [hand[0] + 0.09, hand[1] + 0.02]]);
      g.fillStyle = up > 0.8 ? "#ff7a2b" : "#c2481c";
      g.beginPath();
      g.arc(hand[0] + 0.1, hand[1] + 0.02, 0.022, 0, 7);
      g.fill();
      for (let k = 0; k < 4; k++) {
        const age = (time * 0.45 + k / 4) % 1;
        g.fillStyle = `rgb(220 224 235 / ${0.3 * (1 - age)})`;
        g.beginPath();
        g.arc(hand[0] + 0.1 + Math.sin(age * 6 + k) * 0.05, hand[1] + 0.05 + age * 0.75, 0.03 + age * 0.1, 0, 7);
        g.fill();
      }
    }
  }
  g.restore();
}

/** Люди стоять на узбіччі за дальньою смугою. */
export function drawPeople(g: CanvasRenderingContext2D, people: Person[], sx: (metres: number) => number, ground: number, scale: number, width: number, time: number, hype: number) {
  for (const p of people) {
    const x = sx(p.x);
    if (x < -scale || x > width + scale) continue;
    g.save();
    g.translate(x, ground);
    g.scale(scale * 0.8, -scale * 0.8);
    g.translate(-p.x, 0);
    drawPerson(g, p, time, hype);
    g.restore();
  }
}
