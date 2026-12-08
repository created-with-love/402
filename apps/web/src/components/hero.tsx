"use client";

import { type CatalogCar, Run, TICK, type Weather } from "@402/core";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { coast, pace } from "@/lib/coast";
import { useTr } from "./i18n";
import { Track, type TrackCar } from "./track";

const COLORS = ["var(--car-a)", "var(--car-b)"] as const;
/** Скільки авто стоять серед глядачів і скільки чекаємо після фінішу, с */
const STAGE = 2.5;
const AFTER = 15;
/** Погода по колу. Без снігу: там їдуть задовго для першого екрана */
const SKIES: Weather[] = ["clear", "rain", "cool", "heat"];

const cars = (runs: Run[], t = 0): TrackCar[] =>
  runs.map((run) => {
    const { state: s } = run;
    return run.finished ? coast(run, t - s.tick * TICK) : { kmh: s.v * 3.6, gear: s.gear + 1, x: s.x, spin: s.wheelspin, burnout: t < -1 && run.car.engine.fuel !== "electric" };
  });

/** Перший екран: справжній заїзд тією самою фізикою, по колу з різними парами. */
export function Hero({ pairs, count }: { pairs: CatalogCar[][]; count: number }) {
  const tr = useTr();
  const [round, setRound] = useState(0);
  const pair = pairs[round % pairs.length];
  const weather = SKIES[round % SKIES.length];
  const still = useMemo(() => ({ t: 0, cars: cars(pair.map((c) => new Run(c))) }), [pair]);
  const [frame, setFrame] = useState<{ pair: CatalogCar[]; t: number; cars: TrackCar[] } | null>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const runs = pair.map((c) => new Run(c, 0, weather));
    let raf = 0;
    let t = -STAGE;
    let last = performance.now();
    let done = 0;
    const loop = (now: number) => {
      // Після схованої вкладки продовжуємо з того самого місця
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const [me, rival] = cars(runs, t);
      t += dt * pace(me.x, rival.x);
      for (const run of runs) while (!run.finished && run.state.tick * TICK < t) run.step(true);
      setFrame({ pair, t: Math.max(0, t), cars: cars(runs, t) });
      if (runs.every((r) => r.finished)) done += dt;
      if (done > AFTER) setRound((r) => r + 1);
      else raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pair, round, weather]);

  const shown = frame?.pair === pair ? frame : still;
  return (
    <section className="relative left-1/2 -mt-2 w-screen -translate-x-1/2 overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 pb-7 pt-4 sm:pt-8 flat:pb-4 flat:pt-2">
        <h1 className="display text-[clamp(3.2rem,11vw,8.5rem)] uppercase leading-[0.88] flat:text-5xl">
          {tr("Чверть милі.", "402 metres.")}<br />
          <span className="text-accent">{tr("Без відмазок.", "No excuses.")}</span>
        </h1>
        <div className="mt-6 flat:mt-4 flex flex-wrap items-center gap-x-8 gap-y-5">
          <Link href="/race" className="cta px-12 py-4 text-2xl">{tr("На старт", "Race now")}</Link>
          <Link href="/race?c=1" className="chip border-accent px-6 py-3 text-lg text-ink">{tr("Кинути виклик другу", "Challenge a friend")}</Link>
          <p className="max-w-md text-balance text-lg text-muted">
            {tr(`${count} справжніх авто, реальна фізика і твоя реакція на зелений.`, `${count} real cars, real physics and your reaction to green.`)}
          </p>
        </div>
      </div>
      <Track cars={pair} state={shown.cars} weather={weather} colors={COLORS} demo />
    </section>
  );
}
