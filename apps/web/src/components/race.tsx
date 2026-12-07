"use client";

import { type CatalogCar, type Duel, encodeDuel, QUARTER_MILE, Run, simulate, type Stage, TICK, tune } from "@402/core";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { title } from "@/lib/car";
import { beep, CrowdSound, EngineSound, Mixer } from "@/lib/engine-sound";
import { CarCard } from "./car-card";
import { Garage } from "./garage";
import { Gauge, ShiftLights } from "./gauge";
import { coast, nearCrowd, PARTY, pace } from "@/lib/coast";
import { carThumb } from "@/lib/photos";
import { Intro, type Mode } from "./intro";
import { duckRadio } from "./radio";
import { Share } from "./share";
import { SpeedChart } from "./speed-chart";
import { Track } from "./track";

const COLORS = ["var(--car-a)", "var(--car-b)"] as const;
const LIGHTS = 3;
const LIGHT_MS = 700;
const VOLUME = 0.7;
/** Пауза перед зеленим щоразу інша, інакше старт можна вивчити напам'ять */
const MAX_PAUSE_MS = 1200;
/** Скільки після фінішу пробіл ще не запускає реванш: гравець міг тиснути передачу */
const REMATCH_MS = 800;
const DOUBLE_TAP_MS = 400;
/** Реакція суперника, с: від дуже швидкої людини до звичайної */
const humanReaction = () => 0.2 + Math.round(Math.random() * 150) / 1000;
const fullTitle = (c: CatalogCar) => `${title(c)} (${c.generation})`;
const sec = (n: number | null) => (n === null ? "не досяг" : `${n.toFixed(2)}\u00a0с`);

type Phase = "idle" | "lights" | "running" | "done" | "foul";

interface Frame {
  t: number;
  cars: { kmh: number; rpm: number; gear: number; x: number; spin: boolean; burnout?: boolean }[];
}

/** Живий заїзд поза React: цикл анімації не повинен залежати від рендерів. */
interface Session {
  runs: Run[];
  sounds: EngineSound[];
  crowd: CrowdSound | null;
  /** Натовп уже привітав старт і приїзд */
  cheered: 0 | 1 | 2;
  lastGears: number[];
  /** Коли засвітився перший жовтий і коли буде зелений, мс */
  begin: number;
  green: number;
  /** Реакція суперника, с */
  rival: number;
  lightsOn: number;
  /** Через скільки секунд після зеленого рушив гравець; null, поки стоїть */
  reaction: number | null;
  raf: number;
  /** Обидва перетнули фініш і гальмують */
  done: boolean;
}

/** offsets: затримка старту кожного авто, щоб знати, скільки минуло після його фінішу */
const snapshot = (runs: Run[], t: number, offsets = [0, 0]): Frame => ({
  t,
  cars: runs.map((run, i) => {
    const { state: s } = run;
    if (run.finished) return coast(run, t - offsets[i] - s.tick * TICK);
    return { kmh: s.v * 3.6, rpm: s.rpm, gear: s.gear + 1, x: s.x, spin: s.wheelspin };
  }),
});

function shiftNote(rpm: number, ideal: number, redline: number) {
  if (rpm > redline - 40) return "Пізно: відсічка";
  const diff = rpm - ideal;
  if (Math.abs(diff) <= redline * 0.035) return "Ідеально!";
  return diff < 0 ? "Зарано" : "Запізно";
}

interface Props {
  cars: CatalogCar[];
  mine: string;
  rival: string;
  /** Авто задані й лише механіка: дуель або заїзд дня */
  locked?: boolean;
  /** Суперник повторює записаний заїзд */
  duel?: Duel;
  rivalReaction?: number;
  /** total: реакція разом із 402 м, null на фальстарті */
  onResult?: (total: number | null, won: boolean) => void;
}

export function Race({ cars, mine, rival, locked = false, duel, rivalReaction, onResult }: Props) {
  const pick = (...slugs: string[]) => slugs.map((s) => cars.find((c) => c.slug === s)).find(Boolean) ?? cars[0];
  const [a, setA] = useState(() => pick(mine, "bmw-3-series-f30-340i"));
  const [b, setB] = useState(() => pick(rival, "bmw-m3-e46-m3"));
  const [mode, setMode] = useState<Mode>("manual");
  const [sound, setSound] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lights, setLights] = useState(0);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [note, setNote] = useState("");
  const [finish, setFinish] = useState<{ reaction: number; rival: number; runs: Run[] } | null>(null);
  const session = useRef<Session | null>(null);
  const audio = useRef<Mixer | null>(null);
  const arena = useRef<HTMLElement>(null);
  const starting = useRef(false);
  /** Коли скінчився заїзд, мс */
  const ended = useRef(0);
  const [garage, setGarage] = useState<0 | 1 | null>(null);
  const [intro, setIntro] = useState(false);
  const [noAudio, setNoAudio] = useState(false);

  const [stages, setStages] = useState<readonly [Stage, Stage]>(duel ? [duel.stage, duel.stage] : [0, 0]);
  const stock = useMemo(() => [a, b], [a, b]);
  const pair = useMemo(() => stock.map((c, i) => tune(c, stages[i])), [stock, stages]);
  const shown = useMemo(() => frame ?? snapshot(pair.map((c) => new Run(c)), 0), [frame, pair]);
  const shiftPoints = useMemo(() => new Run(pair[0]).shiftPoints, [pair]);
  const manual = mode === "manual";
  const report = useRef(onResult);
  useEffect(() => {
    report.current = onResult;
  });
  const busy = phase === "lights" || phase === "running";

  const end = useCallback((next: Phase) => {
    const s = session.current;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    // На фініші лишаємо час на відстріли після скидання газу
    s.sounds.forEach((x) => x.stop(next === "done" ? 0.35 : 0.12));
    if (next === "foul") s.crowd?.shout("ohhh", 0.9);
    s.crowd?.stop(next === "done" ? 6 : next === "foul" ? 4 : 0.3);
    session.current = null;
    duckRadio(false);
    setPhase(next);
  }, []);

  useEffect(
    () => () => {
      const s = session.current;
      if (s) {
        duckRadio(false);
        cancelAnimationFrame(s.raf);
        s.sounds.forEach((x) => x.stop());
        s.crowd?.stop(0.1);
      }
      void audio.current?.ctx.close();
      audio.current = null;
      session.current = null;
    },
    [],
  );

  useEffect(() => {
    if (audio.current) audio.current.master.gain.value = sound ? VOLUME : 0;
  }, [sound]);

  useEffect(() => {
    if (!locked && localStorage.getItem("mode") === "auto") setMode("auto");
  }, [locked]);

  // Мініатюри гаража заздалегідь, інакше вони вискакують просто під час гортання
  useEffect(() => {
    if (locked) return;
    const timer = setTimeout(() => {
      for (const src of new Set(cars.map(carThumb))) if (src) new Image().src = src;
    }, 800);
    return () => clearTimeout(timer);
  }, [cars, locked]);

  // У схованій вкладці анімація стоїть, а звук грав би далі
  useEffect(() => {
    const onVisibility = () => void (document.hidden ? audio.current?.ctx.suspend() : audio.current?.ctx.resume());
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  function reset() {
    end("idle");
    setPhase("idle");
    setFrame(null);
    setFinish(null);
    setNote("");
    setLights(0);
  }

  function choose(next: Mode) {
    localStorage.setItem("mode", next);
    setMode(next);
  }

  async function start(chosen: Mode = mode) {
    if ((session.current && !session.current.done) || starting.current) return;
    if (!localStorage.getItem("mode")) return setIntro(true);
    starting.current = true;
    duckRadio(true);
    if (!noAudio) {
      try {
        audio.current ??= await Mixer.create(sound ? VOLUME : 0);
        await Promise.all(pair.map((c) => audio.current?.load(c.engine)));
      } catch {
        audio.current = null;
        setNoAudio(true);
      }
    }
    starting.current = false;
    end("idle");
    const mixer = audio.current;
    void mixer?.ctx.resume();

    reset();
    const begin = performance.now();
    const s: Session = {
      runs: pair.map((c) => new Run(c)),
      // Суперник далі від мікрофона, щоб власний мотор було добре чути
      sounds: mixer ? pair.map((c, i) => new EngineSound(mixer, c.engine, i ? 0.6 : -0.1, i ? 0.2 : 1, stages[i])) : [],
      crowd: mixer && new CrowdSound(mixer),
      cheered: 0,
      lastGears: [0, 0],
      begin,
      green: begin + LIGHTS * LIGHT_MS + Math.random() * MAX_PAUSE_MS,
      // На автоматі ніхто не реагує: порівнюємо самі авто
      rival: chosen === "auto" ? 0 : (duel?.reaction ?? rivalReaction ?? humanReaction()),
      lightsOn: 0,
      reaction: chosen === "manual" ? null : 0,
      raf: 0,
      done: false,
    };
    session.current = s;
    setPhase("lights");

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    let rate = 1;
    const loop = (now: number) => {
      // Сповільнення біля фінішу: старт відсувається вперед, тож годинник заїзду йде повільніше
      s.green += Math.max(0, now - last) * (1 - rate);
      last = now;
      const t = (now - s.green) / 1000;
      const on = t >= 0 ? LIGHTS + 1 : Math.max(0, Math.min(LIGHTS, Math.floor((now - s.begin) / LIGHT_MS) + 1));
      if (on !== s.lightsOn) {
        s.lightsOn = on;
        setLights(on);
        if (mixer) beep(mixer, on > LIGHTS);
        if (on > LIGHTS) setPhase("running");
      }
      s.runs.forEach((run, i) => {
        const offset = i === 0 ? s.reaction : s.rival;
        const moving = offset !== null && t >= offset && !run.finished;
        if (moving) while (!run.finished && run.state.tick * TICK < t - offset) {
          const ghost = i > 0 && duel;
          if (ghost && run.state.tick === ghost.shiftTicks[run.shiftTicks.length]) run.shiftUp();
          run.step(ghost ? false : i > 0 || chosen === "auto");
        }
        if (!run.finished) s.sounds[i]?.update(run.state, moving);
        if (run.state.gear !== s.lastGears[i]) {
          s.lastGears[i] = run.state.gear;
          s.sounds[i]?.shift();
        }
      });
      const next = snapshot(s.runs, Math.max(0, t), [s.reaction ?? 0, s.rival]);
      s.runs.forEach((run, i) => run.finished && s.sounds[i]?.update({ rpm: next.cars[i].rpm, shiftLeft: 0 }, false));
      if (!calm) {
        rate = pace(next.cars[0].x, next.cars[1].x);
        if (t < -0.9) next.cars.forEach((c, i) => (c.burnout = pair[i].engine.fuel !== "electric"));
      }
      setFrame(next);
      const { x } = next.cars[0];
      s.crowd?.update(nearCrowd(x));
      if (s.cheered === 0 && x > 0.5) {
        s.cheered = 1;
        s.crowd?.shout("hurray", 0.6);
      } else if (s.cheered === 1 && x > PARTY - 40) {
        s.cheered = 2;
        s.crowd?.shout("applause", 0.65);
        s.crowd?.shout("hurray", 0.65, 0.6);
      }
      if (!s.done && s.runs.every((r) => r.finished)) {
        // Результат одразу, а авто ще гальмують
        s.done = true;
        const [my, other] = [s.reaction ?? 0, s.rival].map((r, i) => r + s.runs[i].result().quarterMile);
        ended.current = now;
        setFinish({ reaction: s.reaction ?? 0, rival: s.rival, runs: s.runs });
        report.current?.(my, my < other);
        setPhase("done");
        duckRadio(false);
      }
      if (s.done && next.cars.every((c) => c.kmh <= 0)) end("done");
      else s.raf = requestAnimationFrame(loop);
    };
    s.raf = requestAnimationFrame(loop);
  }

  /** Одна кнопка: спершу газ, далі передачі. */
  const act = useCallback(() => {
    const s = session.current;
    if (!s || s.done || !manual) return;
    // «Газ» з'являється під тим самим пальцем, що й «Старт»: подвійний дотик не фальстарт
    if (performance.now() - s.begin < DOUBLE_TAP_MS) return;
    const t = (performance.now() - s.green) / 1000;
    if (s.reaction === null) {
      if (t < 0) {
        ended.current = performance.now();
        end("foul");
        report.current?.(null, false);
        return;
      }
      // Рівно мілісекунди: так само реакція записується у виклик
      s.reaction = Math.round(t * 1000) / 1000;
      return;
    }
    const run = s.runs[0];
    if (run.finished || run.state.shiftLeft > 0 || run.state.gear >= run.car.gearbox.ratios.length - 1) return;
    setNote(shiftNote(run.state.rpm, run.shiftPoints[run.state.gear], run.car.engine.redline));
    run.shiftUp();
  }, [manual, end]);

  useEffect(() => {
    if (!busy || !manual) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
      e.preventDefault();
      if (e.type === "keydown" && !e.repeat) act();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [busy, manual, act]);

  // На телефоні кнопка «Старт» нижче за трасу, а в заїзді дня над трасою ще заголовок
  useEffect(() => {
    if (phase !== "lights") return;
    if (locked || matchMedia("(height < 31.25rem)").matches) arena.current?.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: 0 });
  }, [phase, locked]);

  // Реванш пробілом. Без залежностей, щоб start завжди був свіжий
  useEffect(() => {
    if (phase !== "done" && phase !== "foul") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || document.querySelector("dialog[open]") || (e.target as Element).closest?.("button, a, input, label, [tabindex]")) return;
      e.preventDefault();
      if (!e.repeat && performance.now() - ended.current > REMATCH_MS) void start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const results = finish?.runs.map((r) => r.result());
  const totals = results?.map((r, i) => r.quarterMile + (i ? finish!.rival : finish!.reaction));
  const gap = totals ? Math.abs(totals[0] - totals[1]) : 0;
  const ideal = useMemo(() => simulate(pair[0]).quarterMile, [pair]);

  const racing = phase !== "idle";
  const won = totals && totals[0] < totals[1];

  return (
    <>
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center gap-2 phone:gap-1.5 ${racing ? "phone:hidden" : ""}`}>
        {!locked && <div role="group" aria-label="Коробка" className="flex gap-2 phone:gap-1.5">
          {(["manual", "auto"] as const).map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              disabled={busy}
              onClick={() => {
                choose(m);
                reset();
              }}
              className="chip disabled:opacity-60"
            >
              {m === "manual" ? "Механіка" : "Автомат"}
            </button>
          ))}
        </div>}
        <button aria-pressed={sound && !noAudio} disabled={noAudio} onClick={() => setSound(!sound)} className="chip">
          {noAudio ? "Звук недоступний" : sound ? <>Звук<span className="phone:hidden"> заїзду</span></> : <><span className="phone:hidden">Заїзд без звуку</span><span className="hidden phone:inline">Без звуку</span></>}
        </button>
        <button disabled={busy} onClick={() => setIntro(true)} aria-label="Як грати" className="chip disabled:opacity-60"><span className="phone:hidden">Як грати</span><span aria-hidden className="hidden font-bold phone:inline">?</span></button>
      </div>

      {!racing && duel && (
        <div className="rounded-2xl border border-accent/60 bg-panel p-4 text-center sm:p-6">
          <h1 className="display text-3xl sm:text-5xl">Виклик: побий {duel.total.toFixed(2)}&nbsp;с</h1>
          <p className="mt-2 text-balance text-muted">
            Авто однакові, тож вирішують старт і передачі. У записі: реакція {duel.reaction.toFixed(2)}&nbsp;с, 402 м за {duel.result.quarterMile.toFixed(2)}&nbsp;с.
          </p>
          <button onClick={() => start()} className="cta mt-4 px-16 py-4 text-2xl phone:hidden">Старт</button>
        </div>
      )}

      {!racing && (
        <>
          <div className="relative grid gap-4 md:grid-cols-2 flat:grid-cols-2">
            {stock.map((car, i) => (
              <CarCard key={i} locked={locked} car={car} stage={stages[i]} onStage={(s) => setStages(i ? [stages[0], s] : [s, stages[1]])} label={i ? (duel ? "Запис суперника" : "Суперник") : "Твоє авто"} color={COLORS[i]} onChange={() => setGarage(i as 0 | 1)} />
            ))}
            <span aria-hidden className="display pointer-events-none absolute left-1/2 top-[38%] hidden -translate-x-1/2 text-6xl drop-shadow-[0_4px_16px_#000] md:block">VS</span>
          </div>
          <div className="flex flex-col items-center gap-3 pt-2 phone:hidden">
            {!duel && <button onClick={() => start()} className="cta px-16 py-4 text-2xl">Старт</button>}
            {manual && <p className="text-center text-sm text-muted pointer-coarse:hidden">Пробіл, ↑ або велика кнопка: газ на зелений, далі передачі</p>}
          </div>
        </>
      )}

      {racing && (
        <section ref={arena} className="overflow-hidden rounded-2xl bg-panel">
          <div className="relative">
            <Track cars={pair} state={shown.cars} stages={stages} colors={COLORS} />
            {phase === "done" && totals && (
              <p aria-hidden className="display verdict-in pointer-events-none absolute right-4 top-14 text-right text-4xl uppercase leading-none drop-shadow-[0_3px_12px_#000] sm:right-6 sm:text-6xl flat:top-3 flat:text-4xl">
                {gap < 0.005 ? "Нічия" : won ? "Перемога" : manual ? "Поразка" : "Другий"}
                <span className="mt-1 block text-xl text-accent sm:text-3xl">{gap.toFixed(2)} с</span>
              </p>
            )}
            <div
              className={`absolute left-1/2 top-4 flex -translate-x-1/2 flat:left-auto flat:right-3 flat:top-2 flat:translate-x-0 transition-opacity duration-500 ${shown.t > 2.5 ? "opacity-0" : ""} gap-2 rounded-full bg-black/70 px-4 py-2.5`}
              role="img"
              aria-label={lights > LIGHTS ? "Зелений" : `Світлофор: ${lights} з ${LIGHTS}`}
            >
              {Array.from({ length: LIGHTS + 1 }, (_, i) => {
                const on = i === LIGHTS ? lights > LIGHTS : lights > i && lights <= LIGHTS;
                const color = phase === "foul" ? "#ef4444" : on ? (i === LIGHTS ? "#22c55e" : "#facc15") : "#272b38";
                return <span key={i} className="size-5 rounded-full" style={{ background: color, boxShadow: on || phase === "foul" ? `0 0 18px ${color}` : "none" }} />;
              })}
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60">
              {[1, 0].map((i) => (
                <span key={i} className="absolute inset-y-0 left-0" style={{ width: `${Math.min(1, shown.cars[i].x / QUARTER_MILE) * 100}%`, background: COLORS[i], height: i ? "100%" : "50%" }} />
              ))}
            </div>
          </div>

          <div className="space-y-4 p-4 sm:p-5 phone:space-y-2 phone:py-3 flat:py-2">
            {manual && <ShiftLights rpm={shown.cars[0].rpm} shiftAt={shiftPoints[shown.cars[0].gear - 1] ?? Infinity} moving={phase === "running" && shown.cars[0].kmh > 0} />}
            <div className="grid grid-cols-2 items-center gap-4 md:grid-cols-[1fr_1.3fr_1fr] phone:gap-y-2 flat:grid-cols-[1fr_1.3fr_1fr]">
              {pair.map((car, i) => (
                <div key={i} className={`min-w-0 text-center ${i ? "md:order-3 flat:order-3" : ""}`}>
                  <Gauge {...shown.cars[i]} redline={car.engine.redline} gears={car.gearbox.ratios.length} color={COLORS[i]} />
                  <p className="truncate text-sm font-semibold flat:hidden">{title(car)}</p>
                </div>
              ))}
              <div className="relative order-first col-span-2 flex flex-col items-center gap-3 sm:min-h-48 text-center md:order-2 md:col-span-1 phone:min-h-0 phone:gap-1.5 flat:order-2 flat:col-span-1">
                {/* Інші налаштування на телефоні під час заїзду сховані */}
                {!noAudio && (
                  <button onClick={() => setSound(!sound)} aria-label={sound ? "Вимкнути звук заїзду" : "Увімкнути звук заїзду"} className="absolute left-0 top-0.5 hidden size-11 place-items-center rounded-full border border-line phone:grid">
                    <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-2"><path d={`M4 9v6h4l5 4V5L8 9z${sound ? "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" : "M16.5 9.5l5 5M21.5 9.5l-5 5"}`} /></svg>
                  </button>
                )}
                <span className="display text-5xl tabular-nums">{(results ? results[0].quarterMile : shown.t).toFixed(2)}</span>
                <span aria-live="polite" className="min-h-12 text-balance font-semibold phone:min-h-6">
                  {phase === "foul" && "Фальстарт! Дочекайся зеленого."}
                  {phase === "running" && note}
                  {phase === "done" &&
                    totals &&
                    (gap < 0.005 ? "Нічия!" : duel ? `${won ? "Виклик побито" : "Запис швидший"}: ${totals[0].toFixed(2)} проти ${totals[1].toFixed(2)} с` : `${won ? "Перемога" : manual ? "Поразка" : "Перемога суперника"}: ${fullTitle(won ? a : b)}, відрив ${gap.toFixed(2)} с`)}
                </span>
                {busy && manual && (
                  <button onPointerDown={act} className="cta w-full max-w-80 touch-manipulation select-none py-5 text-2xl phone:hidden">
                    {shown.cars[0].kmh > 0 ? "Передача ↑" : "Газ!"}
                  </button>
                )}
                {!busy && (
                  <div className="flex flex-wrap items-center justify-center gap-3 phone:hidden">
                    <button onClick={() => start()} className="cta px-10 py-3 text-xl">Ще раз</button>
                    {locked ? <Link href="/race" className="chip">Вільний заїзд</Link> : <button onClick={reset} className="chip">Змінити авто</button>}
                  </div>
                )}
                {phase === "done" && manual && results && totals && finish && (
                  <>
                    <p className="text-sm tabular-nums text-muted">
                      Втрачено: старт {finish.reaction.toFixed(2)}&nbsp;с, передачі {Math.max(0, results[0].quarterMile - ideal).toFixed(2)}&nbsp;с
                    </p>
                    <Share
                      key={totals[0]}
                      path={`/race?d=${encodeDuel({ slug: a.slug, stage: stages[0], reaction: finish.reaction, shiftTicks: results[0].shiftTicks }, results[0].quarterMile)}`}
                      text={`Побий мої ${totals[0].toFixed(2)} с на ${title(a)} ${a.generation}${stages[0] ? ` Stage ${stages[0]}` : ""}:`}
                      label={duel ? "Відповісти на виклик" : "Кинути виклик"}
                    />
                  </>
                )}
                {!busy && <p className="hidden text-xs text-muted sm:block pointer-coarse:hidden">Пробіл: реванш</p>}
              </div>
            </div>
          </div>
        </section>
      )}

      {phase === "done" && results && finish && (
        <section className="grid gap-6 rounded-2xl bg-panel p-4 sm:p-5 md:grid-cols-2">
          <SpeedChart cars={pair} shifts={results.map((r) => r.shiftTicks)} colors={COLORS} names={pair.map(fullTitle)} />
          <table className="w-full self-start text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-2 font-normal">Результат</th>
                {pair.map((c, i) => (
                  <th key={i} className="py-2 pr-2 font-normal">{c.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums [&_td]:border-t [&_td]:border-line [&_td]:py-2 [&_td]:pr-2">
              <tr className="font-bold"><td>402 м</td>{results.map((r, i) => <td key={i}>{sec(r.quarterMile)}</td>)}</tr>
              {manual && <tr><td>Реакція</td><td>{sec(finish.reaction)}</td><td>{sec(finish.rival)}</td></tr>}
              {manual && totals && <tr><td>Разом із реакцією</td>{totals.map((t, i) => <td key={i}>{sec(t)}</td>)}</tr>}
              {manual && <tr><td>Ідеальні перемикання</td><td>{sec(ideal)}</td><td /></tr>}
              <tr><td>На фініші, км/год</td>{results.map((r, i) => <td key={i}>{r.trapKmh.toFixed(0)}</td>)}</tr>
              <tr><td>0-100 у заїзді</td>{results.map((r, i) => <td key={i}>{sec(r.zeroTo100)}</td>)}</tr>
              <tr><td>0-100, паспорт стоку</td>{pair.map((c, i) => <td key={i}>{c.factory.zeroTo100.toFixed(1)} с</td>)}</tr>
            </tbody>
          </table>
        </section>
      )}

    </div>

      {(!busy || manual) && (
        <div data-bar className="hidden phone:bottom-bar">
          {!racing && <button onClick={() => start()} className="cta h-full flex-1 text-2xl">Старт</button>}
          {busy && <button onPointerDown={act} className="cta h-full flex-1 touch-manipulation select-none text-2xl">{shown.cars[0].kmh > 0 ? "Передача ↑" : "Газ!"}</button>}
          {racing && !busy && (
            <>
              <button onClick={() => start()} className="cta arm h-full flex-1 text-2xl">Ще раз</button>
              {locked ? <Link href="/race" className="chip arm grid place-items-center">Вільний заїзд</Link> : <button onClick={reset} className="chip arm">Змінити авто</button>}
            </>
          )}
        </div>
      )}

      {intro && (
        <Intro
          manualOnly={locked}
          onClose={() => setIntro(false)}
          onChoose={(m) => {
            choose(m);
            setIntro(false);
            void start(m);
          }}
        />
      )}

      {garage !== null && (
        <Garage
          cars={cars}
          heading={garage ? "Обери суперника" : "Обери своє авто"}
          selected={pair[garage]}
          onPick={garage ? setB : setA}
          onClose={() => setGarage(null)}
        />
      )}
    </>
  );
}
