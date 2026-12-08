"use client";

import type { CatalogCar } from "@402/core";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { medals } from "@/lib/best";
import { DRIVE, hp, modelName, title } from "@/lib/car";
import { type Look, loadMine } from "@/lib/look";
import { matcher } from "@/lib/search";
import { carPhoto, carThumb } from "@/lib/photos";
import { useTr } from "./i18n";

const unique = <T,>(list: T[]) => [...new Set(list)];
const modelKey = (c: CatalogCar) => `${c.make} ${c.model}`;
const byPower = (a: CatalogCar, b: CatalogCar) => a.engine.powerKw - b.engine.powerKw;

interface Props {
  cars: CatalogCar[];
  heading: string;
  selected: CatalogCar;
  onPick: (car: CatalogCar) => void;
  /** Лише для свого авто: взяти машину з «Мого гаража» */
  onMine?: (look: Look) => void;
  onClose: () => void;
}

/** Спершу модель, далі покоління, мотор і привід. Пошук веде одразу до версії. */
export function Garage({ cars, heading, selected, onPick, onMine, onClose }: Props) {
  const tr = useTr();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [make, setMake] = useState<string | null>(null);
  /** Авто, яке збирають на другому кроці */
  const [draft, setDraft] = useState<CatalogCar | null>(null);
  /** Де був список, коли відкрили модель */
  const left = useRef(0);

  useEffect(() => dialog.current?.showModal(), []);

  // Посилання на сховище не міняється, поки вікно відкрите
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mine = useMemo(() => (onMine ? loadMine(cars) : null), [cars]);
  const won = useMemo(() => medals(cars), [cars]);
  const models = useMemo(() => {
    const found = new Map<string, CatalogCar[]>();
    for (const c of cars) found.set(modelKey(c), [...(found.get(modelKey(c)) ?? []), c]);
    return [...found.values()];
  }, [cars]);
  const found = useMemo(() => {
    if (!query.trim()) return null;
    const score = matcher(query);
    return cars.map((c) => [c, score(c)] as const).filter(([c, n]) => n && (!make || c.make === make)).sort((a, b) => b[1] - a[1]).map(([c]) => c);
  }, [cars, query, make]);

  const open = Boolean(draft);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = open || found ? 0 : left.current;
  }, [open, found]);

  function pick(car: CatalogCar) {
    onPick(car);
    dialog.current?.close();
  }
  function enter(versions: CatalogCar[]) {
    left.current = list.current?.scrollTop ?? 0;
    setDraft(versions.find((c) => c.slug === selected.slug) ?? versions[versions.length - 1]);
  }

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
            {draft ? <button onClick={() => setDraft(null)} className="chip text-ink">← {tr("Усі моделі", "All models")}</button> : <h2 className="display text-2xl">{heading}</h2>}
            <button onClick={() => dialog.current?.close()} className="chip" aria-label={tr("Закрити гараж", "Close garage")}>{tr("Закрити", "Close")}</button>
          </div>
          {!draft && (
            <>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr("Пошук: ланос, е46 м3, челенджер", "Search: lanos, e46 m3, challenger")}
                aria-label={tr("Пошук авто", "Search cars")}
                className="w-full rounded-xl border border-line bg-panel px-4 py-3 flat:py-2 text-base placeholder:text-muted"
              />
              <div className="flex flex-wrap gap-2 phone:scroller">
                {unique(cars.map((c) => c.make)).map((m) => (
                  <button
                    key={m}
                    className="chip"
                    aria-pressed={make === m}
                    onClick={() => {
                      setMake(make === m ? null : m);
                      left.current = 0;
                      list.current?.scrollTo({ top: 0 });
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {draft ? (
            <Build versions={models.find((m) => modelKey(m[0]) === modelKey(draft))!} car={draft} won={won} onChange={setDraft} />
          ) : found ? (
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {found.map((c) => (
                <li key={c.slug}>
                  <button onClick={() => pick(c)} aria-current={c.slug === selected.slug || undefined} className="flex h-18 w-full items-center gap-3 overflow-hidden rounded-xl bg-panel pr-4 text-left hover:bg-raised aria-[current=true]:ring-2 aria-[current=true]:ring-accent">
                    <Thumb car={c} className="h-full w-26 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{title(c)} {won.get(c.slug)}</b>
                      <span className="block truncate text-sm text-muted">{c.generation} · {c.engine.name}</span>
                    </span>
                    <span className="shrink-0 text-right text-sm tabular-nums"><span className="block">{hp(c)} {tr("к.с.", "hp")}</span><span className="block text-muted">{c.factory.zeroTo100.toFixed(1)} {tr("с", "s")}</span></span>
                  </button>
                </li>
              ))}
              {!found.length && <li className="text-muted">{tr("Нічого не знайшлося.", "Nothing found.")} {make ? tr("Спробуй прибрати марку.", "Try clearing the make.") : tr("Спробуй іншу назву або лише марку.", "Try another name or just the make.")}</li>}
            </ul>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {mine && !make && (
                <li className="col-span-full">
                  <button
                    onClick={() => {
                      onMine?.(mine);
                      dialog.current?.close();
                    }}
                    className="flex w-full items-center justify-between gap-4 rounded-xl border border-accent bg-panel px-4 py-3 text-left hover:bg-raised"
                  >
                    <span><b className="display block text-xl">{mine.name || tr("Моя машина", "My car")}</b><span className="text-sm text-muted">{title(cars.find((c) => c.slug === mine.slug)!)}, {tr("з «Мого гаража»", "from My garage")}</span></span>
                    <span className="font-semibold text-accent">{tr("Взяти", "Take it")}</span>
                  </button>
                </li>
              )}
              {models.filter(([c]) => !make || c.make === make).map((versions) => {
                const gens = unique(versions.map((c) => c.generation));
                const here = versions.some((c) => c.slug === selected.slug);
                return (
                  <li key={modelKey(versions[0])}>
                    <button onClick={() => enter(versions)} aria-current={here || undefined} className="block w-full overflow-hidden rounded-xl bg-panel text-left hover:bg-raised aria-[current=true]:ring-2 aria-[current=true]:ring-accent">
                      <Thumb car={versions[versions.length - 1]} className="aspect-[16/10] w-full" />
                      <span className="block px-3 py-2.5">
                        <span className="block text-xs text-muted">{versions[0].make}</span>
                        <b className="display block truncate text-xl leading-tight">{modelName(versions[0], tr)}</b>
                        <span className="block truncate text-xs text-muted">{gens.join(", ")}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {draft && (
          <div className="flex items-center justify-between gap-4 border-t border-line bg-panel p-4 phone:py-3">
            <p className="min-w-0 leading-tight"><b className="block truncate text-lg">{title(draft)}</b><span className="text-sm tabular-nums text-muted">{draft.generation} · {hp(draft)} {tr("к.с.", "hp")} · {draft.factory.zeroTo100.toFixed(1)} {tr("с до 100", "s to 100")}</span></p>
            <button onClick={() => pick(draft)} className="cta shrink-0 px-8 py-3 text-xl">{tr("Обрати", "Select")}</button>
          </div>
        )}
      </div>
      <span className="sr-only">{tr("Обрано", "Selected")} {title(selected)}</span>
    </dialog>
  );
}

/** Місце під фото відоме наперед, а розпакування разом із кадром: картинка не вискакує під час гортання. */
function Thumb({ car, className }: { car: CatalogCar; className: string }) {
  const src = carThumb(car);
  return (
    <span className={`block overflow-hidden bg-raised ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" width={480} height={300} decoding="sync" className="size-full object-cover" />}
    </span>
  );
}

/** Покоління, мотор, привід. Показуємо лише те, що справді є для цього авто. */
function Build({ versions, car, won, onChange }: { versions: CatalogCar[]; car: CatalogCar; won: Map<string, string>; onChange: (car: CatalogCar) => void }) {
  const tr = useTr();
  const generation = versions.filter((c) => c.generation === car.generation);
  const motors = unique(generation.map((c) => c.engine.code)).map((code) => generation.filter((c) => c.engine.code === code)).sort((a, b) => byPower(a[0], b[0]));
  const motor = generation.filter((c) => c.engine.code === car.engine.code);
  const drives = unique(motor.map((c) => c.drivetrain));
  const same = motor.filter((c) => c.drivetrain === car.drivetrain);
  /** Той самий привід, якщо він є */
  const closest = (list: CatalogCar[]) => list.find((c) => c.drivetrain === car.drivetrain) ?? list[0];
  const { src } = carPhoto(car);

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-5 md:grid-cols-2">
      <div className="space-y-4">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-raised phone:aspect-[2/1]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src && <img key={src} src={src} alt="" className="size-full object-cover" />}
          <h2 className="display absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-4 pb-2 pt-12 text-3xl">{car.make} {modelName(car, tr)}</h2>
        </div>
        <div role="group" aria-label={tr("Покоління", "Generation")}>
          <h3 className="mb-2 font-bold">{tr("Покоління", "Generation")}</h3>
          <div className="flex flex-wrap gap-2">
            {unique(versions.map((c) => c.generation)).map((g) => {
              const inside = versions.filter((c) => c.generation === g);
              return (
                <button key={g} aria-pressed={g === car.generation} onClick={() => g !== car.generation && onChange(closest(inside))} className="chip px-4 py-2 text-base font-semibold">
                  {g} <span className="text-xs font-normal opacity-70">{tr("з", "from")} {Math.min(...inside.map((c) => c.year))}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <div role="group" aria-label={tr("Мотор", "Engine")}>
          <h3 className="mb-2 font-bold">{tr("Мотор", "Engine")}</h3>
          <div className="grid gap-2">
            {motors.map((list) => {
              const [c] = [...list].sort((a, b) => a.name.length - b.name.length);
              return (
                <button key={c.engine.code} aria-pressed={c.engine.code === car.engine.code} onClick={() => c.engine.code !== car.engine.code && onChange(closest(list))} className="flex items-center gap-3 rounded-xl border-2 border-line bg-panel px-4 py-2.5 text-left hover:border-muted aria-pressed:border-accent aria-pressed:bg-accent/15">
                  <span className="min-w-0 flex-1"><b className="block truncate">{c.name} {list.map((x) => won.get(x.slug)).find(Boolean)}</b><span className="block truncate text-sm text-muted">{c.engine.name}</span></span>
                  <span className="shrink-0 font-semibold tabular-nums">{hp(c)} {tr("к.с.", "hp")}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div role="group" aria-label={tr("Привід", "Drivetrain")}>
          <h3 className="mb-2 font-bold">{tr("Привід", "Drivetrain")}</h3>
          <div className="flex flex-wrap gap-2">
            {drives.map((d) => <button key={d} aria-pressed={d === car.drivetrain} onClick={() => d !== car.drivetrain && onChange(motor.find((c) => c.drivetrain === d)!)} className="chip px-4 py-2">{d} <span className="text-xs opacity-70">{tr(...DRIVE[d])}</span></button>)}
          </div>
        </div>
        {same.length > 1 && (
          <div role="group" aria-label={tr("Версія", "Version")}>
            <h3 className="mb-2 font-bold">{tr("Версія", "Version")}</h3>
            <div className="flex flex-wrap gap-2">
              {same.map((c) => <button key={c.slug} aria-pressed={c.slug === car.slug} onClick={() => onChange(c)} className="chip px-4 py-2">{c.name}</button>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
