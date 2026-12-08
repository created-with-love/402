import { FULL_REV } from "@/lib/launch";
import { useTr } from "./i18n";

const START = -120;
const SWEEP = 240;

// Округлення прибирає розбіжності рядків між сервером і браузером під час гідрації
const polar = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)].map((n) => Number(n.toFixed(2)));
};

function arc(from: number, to: number, r: number) {
  const [x1, y1] = polar(from, r);
  const [x2, y2] = polar(to, r);
  return `M${x1} ${y1} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

interface Props {
  kmh: number;
  rpm: number;
  gear: number;
  spin: boolean;
  redline: number;
  /** Скільки передач; 1 це електромобіль */
  gears: number;
  color: string;
}

const SEGMENTS = 48;
const RED = "#ef4444";
const segment = (n: number) => START + (SWEEP * n) / SEGMENTS;

/** Сегменти дуги від from до to: один штрихований контур замість десятків елементів. */
function Segments({ from, to, color, width = 13, opacity = 1 }: { from: number; to: number; color: string; width?: number; opacity?: number }) {
  if (to <= from) return null;
  return <path d={arc(segment(from), segment(to), 86)} pathLength={to - from} strokeDasharray="0.7 0.3" stroke={color} strokeWidth={width} opacity={opacity} fill="none" />;
}

export function Gauge({ kmh, rpm, gear, spin, redline, gears, color }: Props) {
  const tr = useTr();
  const max = Math.ceil((redline + 1) / 1000);
  const step = max > 10 ? 4 : 1;
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const at = (r: number) => Math.round((SEGMENTS * Math.min(r / 1000, max)) / max);
  const red = Math.min(SEGMENTS - 1, at(redline * 0.96));
  const lit = rpm > 50 ? at(rpm) : 0;
  const limit = lit >= red;
  const single = gears === 1;
  const slipping = spin && kmh > 0;

  return (
    <svg viewBox="0 0 200 168" className="mx-auto w-full max-w-64 flat:max-w-30" role="img" aria-label={tr(`${kmh.toFixed(0)} км/год, передача ${gear}`, `${kmh.toFixed(0)} km/h, gear ${gear}`)}>
      <path d={arc(START, START + SWEEP, 97)} stroke={limit ? RED : "#2b3040"} strokeWidth="1.5" fill="none" />
      <Segments from={0} to={red} color="#1f2330" />
      <Segments from={red} to={SEGMENTS} color="#5b1a1f" />
      {/* Широкий напівпрозорий шар дає сяйво без дорогих фільтрів */}
      <Segments from={0} to={lit} color={limit ? RED : color} width={22} opacity={0.18} />
      <Segments from={0} to={Math.min(lit, red)} color={color} />
      <Segments from={red} to={lit} color={RED} />
      {lit > 0 && <Segments from={lit - 1} to={lit} color="#fff" width={17} />}
      {ticks.map((k) => {
        const [x, y] = polar(START + (SWEEP * k) / max, 69);
        return (
          <text key={k} x={x} y={y} fill={k * 1000 >= redline * 0.96 ? "#f87171" : "#9aa1b2"} className="text-[14px] sm:text-[10px]" textAnchor="middle" dominantBaseline="central">
            {k}
          </text>
        );
      })}
      <text x="100" y="86" className="display tabular-nums" fill="#f3f4f8" fontSize="46" textAnchor="middle" dominantBaseline="central">{kmh.toFixed(0)}</text>
      <text x="100" y="117" fill={slipping ? "#f87171" : "#9aa1b2"} className="text-[14px] sm:text-[10px]" textAnchor="middle">{slipping ? tr("буксує", "wheelspin") : tr("км/год", "km/h")}</text>
      <path d="M86 129 H120 L114 161 H80 Z" fill={limit && !single ? RED : "#1f2330"} />
      <text x="99" y="146" className="display" fill="#fff" fontSize="25" textAnchor="middle" dominantBaseline="central">{single ? "D" : gear}</text>
      {!single && gear > 1 && <text x="66" y="147" className="display" fill="#6b7285" fontSize="16" textAnchor="middle" dominantBaseline="central">{gear - 1}</text>}
      {!single && gear < gears && <text x="133" y="147" className="display" fill="#6b7285" fontSize="16" textAnchor="middle" dominantBaseline="central">{gear + 1}</text>}
    </svg>
  );
}

const LEDS = 12;

function light(i: number, lit: number) {
  if (i >= lit) return { background: "#1f2330" };
  const color = lit === LEDS ? RED : i < 5 ? "#22c55e" : i < 9 ? "#facc15" : RED;
  return { background: color, boxShadow: `0 0 ${lit === LEDS ? 18 : 8}px ${color}` };
}

/** Стрічка перемикання: зелені, жовті, червоні; усе червоне означає «зараз». */
/** Оберти перед стартом: бігунок має бути в зеленій зоні, коли відпускаєш газ. */
export function RevBar({ held, zone }: { held: number; zone: [number, number] }) {
  const at = (s: number) => `${Math.min(1, s / FULL_REV) * 100}%`;
  return (
    <div aria-hidden className="relative mx-auto h-3.5 max-w-[31.25rem] -skew-x-12 rounded-sm bg-raised">
      <span className="absolute inset-y-0 rounded-sm bg-green-500/60" style={{ left: at(zone[0]), right: `calc(100% - ${at(zone[1])})` }} />
      <span className="absolute -inset-y-1 w-1.5 rounded-sm bg-white" style={{ left: at(held) }} />
    </div>
  );
}

export function ShiftLights({ rpm, shiftAt, moving }: { rpm: number; shiftAt: number; moving: boolean }) {
  const lit = !moving || !Number.isFinite(shiftAt) ? 0 : Math.max(0, Math.min(LEDS, Math.floor(((rpm / shiftAt - 0.7) / 0.27) * LEDS)));
  return (
    <div className="flex justify-center gap-1.5" aria-hidden data-shift={lit === LEDS || undefined}>
      {Array.from({ length: LEDS }, (_, i) => (
        <span
          key={i}
          className="h-3.5 max-w-9 flex-1 -skew-x-12 rounded-sm"
          style={light(i, lit)}
        />
      ))}
    </div>
  );
}
