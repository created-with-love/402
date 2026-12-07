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
  single: boolean;
  color: string;
}

export function Gauge({ kmh, rpm, gear, spin, redline, single, color }: Props) {
  const max = Math.ceil((redline + 1) / 1000);
  const step = max > 10 ? 4 : 1;
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const angle = (k: number) => START + (SWEEP * Math.min(k, max)) / max;

  return (
    <svg viewBox="0 0 200 165" className="mx-auto w-full max-w-60" role="img" aria-label={`${kmh.toFixed(0)} км/год, передача ${gear}`}>
      <path d={arc(START, START + SWEEP, 88)} stroke="#1f2330" strokeWidth="11" fill="none" />
      <path d={arc(angle(redline / 1000), START + SWEEP, 88)} stroke="#7f1d1d" strokeWidth="11" fill="none" />
      {rpm > 50 && <path d={arc(START, angle(rpm / 1000), 88)} stroke={color} strokeWidth="11" fill="none" />}
      {ticks.map((k) => {
        const [x, y] = polar(angle(k), 71);
        return (
          <text key={k} x={x} y={y} fill={k * 1000 >= redline ? "#f87171" : "#9aa1b2"} className="text-[14px] sm:text-[10px]" textAnchor="middle" dominantBaseline="central">
            {k}
          </text>
        );
      })}
      <text x="100" y="92" className="display" fill="#f3f4f8" fontSize="44" textAnchor="middle" dominantBaseline="central">{kmh.toFixed(0)}</text>
      <text x="100" y="121" fill={spin && kmh > 0 ? "#f87171" : "#9aa1b2"} className="text-[14px] sm:text-[10px]" textAnchor="middle">{spin && kmh > 0 ? "буксує" : "км/год"}</text>
      <text x="100" y="155" className="display" fill="#f3f4f8" fontSize="26" textAnchor="middle">{single ? "D" : gear}</text>
    </svg>
  );
}

const LEDS = 12;

/** Стрічка перемикання: зелені, жовті, червоні; усе червоне означає «зараз». */
export function ShiftLights({ rpm, shiftAt, moving }: { rpm: number; shiftAt: number; moving: boolean }) {
  const lit = !moving || !Number.isFinite(shiftAt) ? 0 : Math.max(0, Math.min(LEDS, Math.floor(((rpm / shiftAt - 0.7) / 0.27) * LEDS)));
  return (
    <div className="flex justify-center gap-1.5" aria-hidden data-shift={lit === LEDS || undefined}>
      {Array.from({ length: LEDS }, (_, i) => (
        <span
          key={i}
          className="h-3 max-w-8 flex-1 -skew-x-12 rounded-sm"
          style={{ background: i >= lit ? "#1f2330" : lit === LEDS ? "#ef4444" : i < 5 ? "#22c55e" : i < 9 ? "#facc15" : "#ef4444" }}
        />
      ))}
    </div>
  );
}
