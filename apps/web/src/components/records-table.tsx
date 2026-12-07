"use client";

import type { Powertrain, RecordEntry, Segment } from "@402/core/records";
import { useState } from "react";
import { photoSrc } from "@/lib/photos";

const TOP = 50;
const POWERTRAINS: Record<Powertrain, string> = { petrol: "Бензин", hybrid: "Гібрид", electric: "Електро" };
const SEGMENTS: Record<Segment, string> = { street: "Стріт", sport: "Спорткари", hyper: "Гіперкари" };
const BASIS = {
  measured: ["Виміряно", "text-emerald-400"],
  derived: ["Розраховано", "text-sky-400"],
  claimed: ["Заявлено", "text-amber-400"],
  unverified: ["Не підтверджено", "text-muted"],
} as const;

function Toggles<T extends string>({ label, options, off, onChange }: { label: string; options: Record<T, string>; off: T[]; onChange: (off: T[]) => void }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {(Object.keys(options) as T[]).map((key) => (
        <button key={key} className="chip" aria-pressed={!off.includes(key)} onClick={() => onChange(off.includes(key) ? off.filter((k) => k !== key) : [...off, key])}>
          {options[key]}
        </button>
      ))}
    </div>
  );
}

export function RecordsTable({ rows }: { rows: RecordEntry[] }) {
  const [noPower, setNoPower] = useState<Powertrain[]>([]);
  const [segment, setSegment] = useState<Segment | null>(null);
  const [measured, setMeasured] = useState(false);
  const found = rows
    .filter((r) => !noPower.includes(r.powertrain) && (!segment || r.segment === segment) && (!measured || r.basis === "measured"))
    .slice(0, TOP);
  const slowest = found.at(-1)?.timeS ?? 1;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Клас авто" className="flex flex-wrap gap-2 phone:scroller">
          <button className="chip" aria-pressed={!segment} onClick={() => setSegment(null)}>Усі класи</button>
          {(Object.keys(SEGMENTS) as Segment[]).map((s) => (
            <button key={s} className="chip" aria-pressed={segment === s} onClick={() => setSegment(s)}>{SEGMENTS[s]}</button>
          ))}
        </div>
        <div className="flex gap-x-6 gap-y-3 phone:scroller phone:gap-x-4">
          <Toggles label="Двигун" options={POWERTRAINS} off={noPower} onChange={setNoPower} />
          <button className="chip" aria-pressed={measured} onClick={() => setMeasured(!measured)}>Лише виміряні</button>
        </div>
      </div>

      <ol className="space-y-2">
        {found.map((r, i) => {
          const src = photoSrc(r.photo);
          return (
            <li key={r.car} className="grid grid-cols-[1.75rem_5.5rem_1fr] items-center gap-x-3 gap-y-2 rounded-xl bg-panel p-3 sm:grid-cols-[2.5rem_8rem_1fr_12rem] sm:gap-x-5">
              <span className={`display text-center text-xl sm:text-3xl ${i < 3 ? "text-accent" : "text-muted"}`}>{i + 1}</span>
              <div className="grid h-16 place-items-center overflow-hidden rounded-lg bg-raised text-xs text-muted sm:h-20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {src ? <img src={src} alt="" loading="lazy" className="size-full object-cover" /> : "без фото"}
              </div>
              <div className="min-w-0">
                <h2 className="font-bold leading-snug">{r.car.replace(/ #\d+$/, "")}</h2>
                <p className="text-xs text-muted">{POWERTRAINS[r.powertrain]} · {SEGMENTS[r.segment]}</p>
                {r.spec && <p className="mt-1 hidden text-sm leading-snug sm:block">{r.spec}</p>}
              </div>
              <div className="col-span-3 sm:col-span-1">
                {r.spec && <p className="mb-2 text-sm leading-snug sm:hidden">{r.spec}</p>}
                <p className="flex items-baseline gap-2">
                  <span className="display text-3xl tabular-nums">{r.timeS.toFixed(2)}</span>
                  <span className="whitespace-nowrap text-sm text-muted">с{r.trapKmh ? `, ${Math.round(r.trapKmh)} км/год` : ""}</span>
                </p>
                <div className="my-1 h-1 rounded-full bg-raised">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(r.timeS / slowest) * 100}%` }} />
                </div>
                {r.note && <p className="text-xs text-amber-400">{r.note}</p>}
                <p className="text-xs">
                  <span className={BASIS[r.basis][1]}>{BASIS[r.basis][0]}</span>{" "}
                  <a href={r.sourceUrl} target="_blank" rel="noreferrer" className="text-muted underline underline-offset-2 hover:text-ink">{r.sourceName}</a>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      {!found.length && <p className="text-muted">За цими фільтрами результатів немає.</p>}
      <p className="mt-6 max-w-3xl text-sm text-muted">
        Показано {found.length}. Це не офіційна таблиця: виміри зроблені в різний час і на різному покритті, а 402 м часто
        без першого фута (rollout). Час за 60-130 миль/год охоплює ширший діапазон, ніж 100-200 км/год. «Розраховано» це
        різниця часів з одного джерела, «Заявлено» це слова виробника, тюнера або преси. У тюнінгу фото базової моделі.
      </p>
    </>
  );
}
