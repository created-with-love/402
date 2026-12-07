"use client";

import type { CatalogCar } from "@402/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { medals } from "@/lib/best";
import { hp, title } from "@/lib/car";
import { carThumb } from "@/lib/photos";

const FUELS = { petrol: "Бензин", diesel: "Дизель", electric: "Електро" } as const;
type Fuel = keyof typeof FUELS;

interface Props {
  cars: CatalogCar[];
  heading: string;
  selected: CatalogCar;
  onPick: (car: CatalogCar) => void;
  onClose: () => void;
}

export function Garage({ cars, heading, selected, onPick, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [make, setMake] = useState<string | null>(null);
  const [fuel, setFuel] = useState<Fuel | null>(null);
  const [awd, setAwd] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "center" });
  }, []);

  const won = useMemo(() => medals(cars), [cars]);

  const groups = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const found = new Map<string, CatalogCar[]>();
    for (const c of cars) {
      const text = `${c.make} ${c.model} ${c.generation} ${c.name} ${c.engine.name}`.toLowerCase();
      if ((make && c.make !== make) || (fuel && c.engine.fuel !== fuel) || (awd && c.drivetrain !== "AWD") || !words.every((w) => text.includes(w))) continue;
      const key = `${c.make} ${c.model} ${c.generation}`;
      found.set(key, [...(found.get(key) ?? []), c]);
    }
    return [...found];
  }, [cars, query, make, fuel, awd]);

  // Новий фільтр показуємо з початку, але не збиваємо прокрутку до вибраного авто при відкритті
  const filtered = Boolean(query || make || fuel || awd);
  useEffect(() => {
    if (filtered) list.current?.scrollTo({ top: 0 });
  }, [filtered, groups]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      aria-label={heading}
      className="m-auto h-[min(92svh,60rem)] w-[min(96vw,72rem)] max-w-none overflow-hidden rounded-2xl border border-line bg-bg p-0 text-ink"
    >
      <div className="flex h-full flex-col">
        <div className="space-y-3 border-b border-line p-4 sm:p-5 flat:space-y-2 flat:px-4 flat:py-2">
          <div className="flex items-center justify-between gap-4">
            <h2 className="display text-2xl">{heading}</h2>
            <button onClick={() => dialog.current?.close()} className="chip" aria-label="Закрити гараж">Закрити</button>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук: f30 340, rs6, e46 m3"
            aria-label="Пошук авто"
            className="w-full rounded-xl border border-line bg-panel px-4 py-3 flat:py-2 text-base placeholder:text-muted"
          />
          <div className="flex flex-wrap gap-2 phone:scroller">
            {[...new Set(cars.map((c) => c.make))].map((m) => (
              <button key={m} className="chip" aria-pressed={make === m} onClick={() => setMake(make === m ? null : m)}>{m}</button>
            ))}
            <span className="mx-1 hidden w-px bg-line sm:block" />
            {(Object.keys(FUELS) as Fuel[]).map((f) => (
              <button key={f} className="chip" aria-pressed={fuel === f} onClick={() => setFuel(fuel === f ? null : f)}>{FUELS[f]}</button>
            ))}
            <button className="chip" aria-pressed={awd} onClick={() => setAwd(!awd)}>Повний привід</button>
          </div>
        </div>
        <div ref={list} className="grid min-h-0 flex-1 auto-rows-max content-start items-start gap-4 overflow-y-auto overscroll-contain p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
          {groups.map(([name, versions]) => {
            const src = carThumb(versions[0]);
            return (
              <section key={name} className="overflow-hidden rounded-xl bg-panel">
                <div className="relative h-36 bg-raised">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src && <img src={src} alt="" className="size-full object-cover" />}
                  <h3 className="display absolute inset-x-0 bottom-0 bg-linear-to-t from-panel to-transparent px-4 pb-1 pt-10 text-xl">{name}</h3>
                </div>
                <ul className="p-2">
                  {versions.map((c) => (
                    <li key={c.slug}>
                      <button
                        onClick={() => {
                          onPick(c);
                          dialog.current?.close();
                        }}
                        aria-current={c.slug === selected.slug || undefined}
                        className="flex w-full items-baseline gap-2 rounded-lg px-2 py-2 phone:py-3 text-left text-sm hover:bg-raised aria-[current=true]:bg-accent aria-[current=true]:text-black"
                      >
                        <span className="min-w-0 flex-1 font-semibold">{c.name} {won.get(c.slug)}</span>
                        <span className="tabular-nums">{hp(c)} к.с.</span>
                        <span className="w-12 text-right tabular-nums">{c.factory.zeroTo100.toFixed(1)} с</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {!groups.length && <p className="col-span-full text-muted">Нічого не знайшлося. Спробуй прибрати фільтр.</p>}
        </div>
      </div>
      <span className="sr-only">Обрано {title(selected)}</span>
    </dialog>
  );
}
