"use client";

import { type CarSpec, type Launch, Run, type Weather } from "@402/core";
import { type KeyboardEvent, type PointerEvent, useMemo, useState } from "react";
import { useTr } from "./i18n";

const W = 440;
const H = 250;
const M = { l: 40, r: 18, t: 10, b: 28 };
const SAMPLE = 0.1;

/** Швидкість кожні 0.1 с до фінішу: повтор заїзду за записаними перемиканнями. */
function trace(car: CarSpec, shiftTicks: number[], launch: Launch, weather: Weather) {
  const run = new Run(car, launch, weather);
  const points = [0];
  while (!run.finished) {
    if (run.state.tick === shiftTicks[run.shiftTicks.length]) run.shiftUp();
    run.step(false);
    if (run.state.tick % 100 === 0) points.push(run.state.v * 3.6);
  }
  return points;
}

export function SpeedChart({ cars, shifts, launches, weather, colors, names }: { weather: Weather; cars: CarSpec[]; shifts: number[][]; launches: Launch[]; colors: readonly string[]; names: string[] }) {
  const tr = useTr();
  const traces = useMemo(() => cars.map((c, i) => trace(c, shifts[i], launches[i], weather)), [cars, shifts, launches, weather]);
  const [hover, setHover] = useState<number | null>(null);
  const last = Math.max(...traces.map((t) => t.length)) - 1;
  const maxV = Math.ceil(Math.max(...traces.flat()) / 50) * 50;
  const x = (i: number) => M.l + ((W - M.l - M.r) * i) / last;
  const y = (v: number) => H - M.b - ((H - M.t - M.b) * v) / maxV;

  function move(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHover(Math.max(0, Math.min(last, Math.round(((px - M.l) / (W - M.l - M.r)) * last))));
  }

  function key(e: KeyboardEvent) {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    setHover((h) => Math.max(0, Math.min(last, (h ?? 0) + d)));
  }

  return (
    <figure className="@container min-w-0">
      <figcaption className="text-sm text-muted">{tr("Швидкість за часом, км/год", "Speed over time, km/h")}</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-pan-y not-focus-visible:outline-none"
        role="img"
        aria-label={tr("Графік швидкості двох авто за часом", "Chart of both cars' speed over time")}
        tabIndex={0}
        onPointerDown={move}
        onPointerMove={move}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
        onKeyDown={key}
        onBlur={() => setHover(null)}
      >
        {Array.from({ length: maxV / 50 + 1 }, (_, i) => i * 50).map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="#272b38" />
            <text x={M.l - 6} y={y(v)} fill="#9aa1b2" className="text-[16px] @md:text-[11px]" textAnchor="end" dominantBaseline="central">{v}</text>
          </g>
        ))}
        {Array.from({ length: Math.floor((last * SAMPLE) / 3) + 1 }, (_, i) => i * 3).map((s) => (
          <text key={s} x={x(s / SAMPLE)} y={H - 8} fill="#9aa1b2" className="text-[16px] @md:text-[11px]" textAnchor="middle">{s} {tr("с", "s")}</text>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={H - M.b} stroke="#9aa1b2" />}
        {traces.map((t, i) => (
          <g key={i}>
            <polyline points={t.map((v, j) => `${x(j)},${y(v)}`).join(" ")} fill="none" stroke={colors[i]} strokeWidth="2" strokeLinejoin="round" />
            {hover !== null && hover < t.length && <circle cx={x(hover)} cy={y(t[hover])} r="4" fill={colors[i]} stroke="#11131a" strokeWidth="2" />}
          </g>
        ))}
      </svg>
      <ul className="space-y-1 text-sm">
        {names.map((name, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="h-0.5 w-5 shrink-0" style={{ background: colors[i] }} />
            <span className="min-w-0 text-muted">{name}</span>
            {/* Місце під значення є завжди, щоб рядки не стрибали */}
            <b className="ml-auto w-20 shrink-0 whitespace-nowrap text-right tabular-nums">{hover !== null && (hover < traces[i].length ? `${traces[i][hover].toFixed(0)} ${tr("км/год", "km/h")}` : tr("фініш", "finished"))}</b>
          </li>
        ))}
        <li className="text-muted">{hover === null ? tr("Наведи або торкнись графіка", "Hover over or tap the chart") : `${(hover * SAMPLE).toFixed(1)} ${tr("с від старту", "s from the start")}`}</li>
      </ul>
    </figure>
  );
}
