"use client";

import type { CatalogCar, Weather } from "@402/core";
import { useEffect, useState } from "react";
import { chassis, DRIVE, hp, title } from "@/lib/car";
import { carPhoto } from "@/lib/photos";
import { currentStreak, days, finishDay } from "@/lib/streak";
import { SKIES, skyLabel } from "@/lib/weather";
import { useTr } from "./i18n";
import { Race } from "./race/race";
import { Share } from "./share";

const TRIES = 3;
/** Суперник дня стартує однаково в усіх */
const RIVAL_REACTION = 0.27;
const KEY = "day";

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
  const tr = useTr();
  // undefined, поки браузер не прочитав сховище
  const [saved, setSaved] = useState<Saved | null | undefined>(undefined);
  useEffect(() => setSaved(load(date, pair)), [date, pair]);

  // Спроба цього заїзду вже записана на зеленому, результат її замінить
  const [open, setOpen] = useState(false);

  const complete = Boolean(saved && saved.tries.length >= TRIES && !open);
  const [streak, setStreak] = useState(0);
  useEffect(() => setStreak(complete ? finishDay(date) : currentStreak(date)), [complete, date]);
  const when = new Date(`${date}T12:00:00Z`).toLocaleDateString(tr("uk-UA", "en-GB"), { day: "numeric", month: "long", timeZone: "UTC" });

  function save(next: Saved) {
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(next);
  }

  const heading = (
    <div>
      <p className="text-sm font-semibold text-accent">{when} · {skyLabel(weather, tr)}{streak > 0 && ` · 🔥 ${tr("серія", "streak")} ${days(streak, tr)}`}</p>
      <h1 className="display text-4xl sm:text-5xl">{tr("Заїзд дня", "Race of the day")}</h1>
    </div>
  );

  if (!saved) {
    return (
      <div className="space-y-5">
        {heading}
        <p className="text-muted">{tr("Одна пара для всіх, нова щодня. Хто швидший на 402 м? На обраному авто поїдеш, у тебе три спроби. Фальстарт теж спроба.", "One pair for everyone, new every day. Which is faster over 402 m? You drive the one you pick and get three attempts. A jump start counts as one.")} {tr("Погода", "Weather")}: {tr(...SKIES[weather].name).toLowerCase()}, {tr(...SKIES[weather].note)}.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {pair.map((car, i) => {
            const { src, credit } = carPhoto(car);
            return (
              <section key={car.slug} className="overflow-hidden rounded-2xl bg-panel" style={{ borderTop: `3px solid var(--car-${i ? "b" : "a"})` }}>
                <div className="relative aspect-[16/10] bg-raised">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src && <img src={src} alt="" className="size-full object-cover" />}
                  {credit && <p className="absolute bottom-1 right-3 max-w-[70%] truncate rounded bg-black/55 px-1 text-[10px] text-white/85">{tr("Фото", "Photo")}: {credit.author || "Commons"}, {credit.license}</p>}
                </div>
                <div className="space-y-3 p-4">
                  <h2 className="display text-2xl sm:text-3xl">{title(car)} {chassis(car)}</h2>
                  <p className="text-sm text-muted">{hp(car)}&nbsp;{tr("к.с.", "hp")} · {car.engine.torqueNm}&nbsp;{tr("Нм", "Nm")} · {car.massKg}&nbsp;{tr("кг", "kg")} · {tr(...DRIVE[car.drivetrain])} {tr("привід", "drive")}</p>
                  <button disabled={saved === undefined} onClick={() => save({ date, pick: car.slug, tries: [] })} aria-label={`${tr("Швидший", "Faster:")} ${title(car)} ${chassis(car)}`} className="cta w-full py-3 text-xl">
                    {tr("Це швидший", "This one is faster")}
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
      label={tr("Поділитися днем", "Share your day")}
      copied={tr("Картку дня скопійовано", "Day card copied")}
      text={tr(
        `402 м, ${when}: ${marks}\n${best === null ? "Жодного фінішу" : `Найкраще ${best.toFixed(2)} с`}, серія ${days(streak, tr)}. Хто швидше?`,
        `402 m, ${when}: ${marks}\n${best === null ? "No finishes" : `Best ${best.toFixed(2)} s`}, ${days(streak, tr)} in a row. Can you beat it?`,
      )}
    />
  );
  const diff = Math.abs(ideal[0] - ideal[1]);
  const faster = title(pair[ideal[0] <= ideal[1] ? 0 : 1]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {heading}
        <ol aria-label={tr("Спроби", "Attempts")} className="flex gap-2">
          {Array.from({ length: TRIES }, (_, i) => {
            const t = open && i === tries.length - 1 ? undefined : tries[i];
            const tone = !t ? "text-muted" : t.won ? "text-green-400" : "text-red-400";
            return (
              <li key={i} className={`min-w-20 rounded-xl bg-panel px-3 py-2 text-center text-sm tabular-nums ${best !== null && t?.total === best ? "ring-1 ring-accent" : ""}`}>
                <span className="block text-xs text-muted">{tr("Спроба", "Try")} {i + 1}</span>
                <b className={tone}>{!t ? "..." : t.total === null ? t.dnf ? tr("Не доїхали", "No finish") : tr("Фальстарт", "Jump start") : `${t.total.toFixed(2)} ${tr("с", "s")}`}</b>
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
          <b>{best === null ? tr("Сьогодні жодного фінішу.", "No finishes today.") : tr(`Найкращий час дня: ${best.toFixed(2)} с.`, `Best time of the day: ${best.toFixed(2)} s.`)}</b>{" "}
          {ideal[mine] <= ideal[rival] ? tr("Вибір влучний", "Good pick") : tr("Вибір хибний", "Wrong pick")}: {tr(
            `за ідеальних перемикань ${faster} швидший на ${diff.toFixed(2)}\u00a0с за розрахунком моделі. Далі можна їздити без заліку, нова пара завтра.`,
            `with perfect shifts the model has the ${faster} ahead by ${diff.toFixed(2)}\u00a0s. You can keep racing for fun; a new pair arrives tomorrow.`,
          )}
          </p>
          {card}
        </div>
      )}
    </div>
  );
}
