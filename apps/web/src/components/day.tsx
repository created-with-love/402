"use client";

import type { CatalogCar, Weather } from "@402/core";
import { useEffect, useState } from "react";
import { hp, title } from "@/lib/car";
import { carPhoto } from "@/lib/photos";
import { currentStreak, days, finishDay } from "@/lib/streak";
import { SKIES, skyLabel } from "@/lib/weather";
import { Race } from "./race";
import { Share } from "./share";

const TRIES = 3;
/** Суперник дня стартує однаково в усіх */
const RIVAL_REACTION = 0.27;
const KEY = "day";
const DRIVE = { RWD: "задній", FWD: "передній", AWD: "повний" } as const;

interface Try {
  /** Реакція разом із 402 м; null це фальстарт */
  total: number | null;
  won: boolean;
  /** Поїхали, але не доїхали: здача або закрита сторінка */
  dnf?: boolean;
}
interface Saved {
  date: string;
  pick: string;
  tries: Try[];
}

function load(date: string, pair: CatalogCar[]): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    return saved?.date === date && pair.some((c) => c.slug === saved.pick) && Array.isArray(saved.tries) ? saved : null;
  } catch {
    return null;
  }
}

/** Заїзд дня: спершу вгадай швидше авто, далі три спроби на ньому. */
export function Day({ date, weather, pair, ideal }: { date: string; weather: Weather; pair: CatalogCar[]; ideal: number[] }) {
  // undefined, поки браузер не прочитав сховище
  const [saved, setSaved] = useState<Saved | null | undefined>(undefined);
  useEffect(() => setSaved(load(date, pair)), [date, pair]);

  // Спроба цього заїзду вже записана на зеленому, результат її замінить
  const [open, setOpen] = useState(false);

  const complete = Boolean(saved && saved.tries.length >= TRIES && !open);
  const [streak, setStreak] = useState(0);
  useEffect(() => setStreak(complete ? finishDay(date) : currentStreak(date)), [complete, date]);
  const when = new Date(`${date}T12:00:00Z`).toLocaleDateString("uk-UA", { day: "numeric", month: "long", timeZone: "UTC" });

  function save(next: Saved) {
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(next);
  }

  const heading = (
    <div>
      <p className="text-sm font-semibold text-accent">{when} · {skyLabel(weather)}{streak > 0 && ` · 🔥 серія ${days(streak)}`}</p>
      <h1 className="display text-4xl sm:text-5xl">Заїзд дня</h1>
    </div>
  );

  if (!saved) {
    return (
      <div className="space-y-5">
        {heading}
        <p className="text-muted">Одна пара для всіх, нова щодня. Хто швидший на 402 м? На обраному авто поїдеш, у тебе три спроби. Фальстарт теж спроба. Погода {SKIES[weather].name.toLowerCase()}: {SKIES[weather].note}.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {pair.map((car, i) => {
            const { src, credit } = carPhoto(car);
            return (
              <section key={car.slug} className="overflow-hidden rounded-2xl bg-panel" style={{ borderTop: `3px solid var(--car-${i ? "b" : "a"})` }}>
                <div className="relative aspect-[16/10] bg-raised">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src && <img src={src} alt="" className="size-full object-cover" />}
                  {credit && <p className="absolute bottom-1 right-3 max-w-[70%] truncate rounded bg-black/55 px-1 text-[10px] text-white/85">Фото: {credit.author || "Commons"}, {credit.license}</p>}
                </div>
                <div className="space-y-3 p-4">
                  <h2 className="display text-2xl sm:text-3xl">{title(car)} {car.generation}</h2>
                  <p className="text-sm text-muted">{hp(car)}&nbsp;к.с. · {car.engine.torqueNm}&nbsp;Нм · {car.massKg}&nbsp;кг · {DRIVE[car.drivetrain]} привід</p>
                  <button disabled={saved === undefined} onClick={() => save({ date, pick: car.slug, tries: [] })} aria-label={`Швидший ${title(car)} ${car.generation}`} className="cta w-full py-3 text-xl">
                    Це швидший
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  const mine = pair.findIndex((c) => c.slug === saved.pick);
  const rival = 1 - mine;
  const { tries } = saved;
  const times = tries.flatMap((t) => t.total ?? []);
  const best = times.length ? Math.min(...times) : null;
  const over = complete;
  const marks = tries.map((t) => (t.won ? "🟩" : t.total === null ? "🟥" : "🟨")).join("");
  // Без назв авто, щоб друзі вгадували самі
  const card = (
    <Share
      path="/day"
      label="Поділитися днем"
      copied="Картку дня скопійовано"
      text={`402 м, ${when}: ${marks}\n${best === null ? "Жодного фінішу" : `Найкраще ${best.toFixed(2)} с`}, серія ${days(streak)}. Хто швидше?`}
    />
  );
  const diff = Math.abs(ideal[0] - ideal[1]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {heading}
        <ol aria-label="Спроби" className="flex gap-2">
          {Array.from({ length: TRIES }, (_, i) => {
            const t = open && i === tries.length - 1 ? undefined : tries[i];
            const tone = !t ? "text-muted" : t.won ? "text-green-400" : "text-red-400";
            return (
              <li key={i} className={`min-w-20 rounded-xl bg-panel px-3 py-2 text-center text-sm tabular-nums ${best !== null && t?.total === best ? "ring-1 ring-accent" : ""}`}>
                <span className="block text-xs text-muted">Спроба {i + 1}</span>
                <b className={tone}>{!t ? "..." : t.total === null ? t.dnf ? "Не доїхали" : "Фальстарт" : `${t.total.toFixed(2)} с`}</b>
              </li>
            );
          })}
        </ol>
      </div>
      <Race
        cars={pair}
        mine={pair[mine].slug}
        rival={pair[rival].slug}
        locked
        weather={weather}
        rivalReaction={RIVAL_REACTION}
        extra={over && card}
        onGreen={() => {
          if (over) return;
          setOpen(true);
          save({ ...saved, tries: [...tries, { total: null, won: false, dnf: true }] });
        }}
        onResult={(total, won) => {
          if (over) return;
          setOpen(false);
          if (!open) save({ ...saved, tries: [...tries, { total, won }] });
          else if (total !== null) save({ ...saved, tries: [...tries.slice(0, -1), { total, won }] });
        }}
      />
      {/* Під заїздом, щоб на фініші сторінка не зсувалася */}
      {over && (
        <div className="space-y-3 rounded-2xl bg-panel p-4">
          <p aria-hidden className="text-center text-3xl tracking-widest">{marks}</p>
          <p role="status">
          <b>{best === null ? "Сьогодні жодного фінішу." : `Найкращий час дня: ${best.toFixed(2)} с.`}</b>{" "}
          {ideal[mine] <= ideal[rival] ? "Вибір влучний" : "Вибір хибний"}: за ідеальних перемикань {title(pair[ideal[0] <= ideal[1] ? 0 : 1])} швидший на {diff.toFixed(2)}&nbsp;с за розрахунком моделі. Далі можна їздити без заліку, нова пара завтра.
          </p>
          {card}
        </div>
      )}
    </div>
  );
}
