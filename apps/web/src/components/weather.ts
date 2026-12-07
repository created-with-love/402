import { hash, kyivDate } from "@/lib/day";
import { drawPeople, limb, line } from "./crowd";

type G = CanvasRenderingContext2D;
export type Weather = "clear" | "rain" | "snow" | "fog";

/** Погода дня, однакова для всіх. Лише картинка: на час вона не впливає. */
export function todayWeather(date = kyivDate()): Weather {
  const winter = [12, 1, 2].includes(Number(date.slice(5, 7)));
  return (["clear", winter ? "snow" : "rain", "fog", winter ? "snow" : "rain"] as const)[(hash(`${date} weather`) >>> 9) % 4];
}

export const SKY: Record<Weather, [string, string, string]> = {
  clear: ["#060912", "#141a31", "#5a2416"],
  rain: ["#06080c", "#111a24", "#24343f"],
  snow: ["#0a0d16", "#1a2136", "#4a4560"],
  fog: ["#0c0d12", "#22242c", "#4b443f"],
};

const frac = (n: number) => n - Math.floor(n);

/** Зорі й місяць за містом. */
export function drawStars(g: G, w: number, road: number, time: number) {
  g.fillStyle = "#dfe7ff";
  for (let k = 0; k < 46; k++) {
    g.globalAlpha = 0.35 + 0.3 * Math.sin(time * 1.3 + k * 2.1);
    g.fillRect(frac(k * 0.618) * w, frac(k * 0.377) * road * 0.55, k % 7 ? 1.3 : 2.2, k % 7 ? 1.3 : 2.2);
  }
  g.globalAlpha = 1;
  g.fillStyle = "#f1ead6";
  g.beginPath();
  g.arc(w * 0.68, road * 0.22, 13, 0, 7);
  g.fill();
  g.fillStyle = "#0a0f1e";
  g.beginPath();
  g.arc(w * 0.68 + 6, road * 0.22 - 3, 11.5, 0, 7);
  g.fill();
}

const FANS = line(182, 24, 5);
const GROUPS = [line(92, 5, 3), line(262, 6, 8), line(352, 5, 11)];

/** Пішохідний міст із глядачами вдалині та гурти людей уздовж траси. */
export function drawRoadside(g: G, sx: (m: number) => number, road: number, scale: number, w: number, time: number, at: number) {
  const [from, to] = [sx(178), sx(206)];
  if (to > -20 && from < w + 20) {
    const deck = road * 0.5;
    drawPeople(g, FANS, sx, deck, scale * 0.34, w, time, Math.abs(at - 185) < 60 ? 1 : 0.2);
    g.fillStyle = "#1d202b";
    for (const x of [from + 10, to - 22]) g.fillRect(x, deck, 12, road - deck);
    g.fillStyle = "#2b2f3d";
    g.fillRect(from, deck, to - from, 10);
    g.fillStyle = "#22d3ee";
    g.fillRect(from, deck + 9, to - from, 2);
    for (let x = Math.max(from, -20); x < Math.min(to, w + 20); x += 14) limb(g, "rgb(160 170 190 / 0.45)", 1, [[x, deck], [x, deck - scale * 0.2]]);
    limb(g, "rgb(160 170 190 / 0.6)", 2, [[from, deck - scale * 0.2], [to, deck - scale * 0.2]]);
  }
  for (const people of GROUPS) drawPeople(g, people, sx, road + 8, scale, w, time, 0.8);
}

/** Опади й туман поверх траси. travel: пройдені метри, щоб краплі летіли назустріч. */
export function drawWeather(g: G, weather: Weather, w: number, h: number, time: number, travel: number, kmh: number, mist: HTMLCanvasElement) {
  if (weather === "clear") return;
  if (weather === "fog") {
    g.globalAlpha = 0.13;
    for (let k = 0; k < 7; k++) {
      const size = w * 0.55;
      const x = frac(k * 0.37 - time * 0.006 - travel * 0.0012) * (w + size) - size;
      g.drawImage(mist, x, h * (0.28 + (k % 3) * 0.12), size, h * 0.42);
    }
    g.globalAlpha = 1;
    return;
  }
  const rain = weather === "rain";
  const count = Math.min(90, Math.round(w / 9));
  // Що швидше авто, то похиліше летить
  const lean = Math.min(26, kmh * 0.12);
  g.beginPath();
  for (let k = 0; k < count; k++) {
    const depth = 0.5 + frac(k * 0.731) * 0.5;
    const y = frac(k * 0.618 + time * (rain ? 1.7 : 0.13) * depth) * (h + 20) - 10;
    const x = frac(k * 0.377 - travel * 0.012 * depth + (rain ? 0 : Math.sin(time * 0.8 + k) * 0.008)) * (w + 40) - 20;
    if (rain) {
      g.moveTo(x, y);
      g.lineTo(x - 2 - lean * depth, y + 13 * depth);
    } else {
      g.moveTo(x, y);
      g.arc(x, y, 1 + depth * 1.3, 0, 7);
    }
  }
  if (rain) {
    g.strokeStyle = "rgb(190 210 235 / 0.32)";
    g.lineWidth = 1.2;
    g.stroke();
  } else {
    g.fillStyle = "rgb(240 245 255 / 0.7)";
    g.fill();
  }
}
