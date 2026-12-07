"use client";

import { type CatalogCar, type Duel, encodeDuel, QUARTER_MILE, Run, simulate, type Stage, TICK, tune } from "@402/core";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { challengeCode, isMine, rememberSent } from "@/lib/challenge";
import { type Drive, DRIVERS, planDrive, stepDriver } from "@/lib/rivals";
import { loadBest, medalFor, saveBest } from "@/lib/best";
import { title } from "@/lib/car";
import { beep, CrowdSound, EngineSound, Mixer } from "@/lib/engine-sound";
import { CarCard } from "./car-card";
import { Garage } from "./garage";
import { Gauge, RevBar, ShiftLights } from "./gauge";
import { FULL_REV, LAUNCH_NOTE, launchOf, revZone } from "@/lib/launch";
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
/** Без газу після зеленого або далеко позаду суперника заїзд закінчується сам, с */
const NO_GAS = 6;
const LEFT_BEHIND = 15;
/** Відрив, за якого спалахує фотофініш, с */
const PHOTO_FINISH = 0.15;
/** Поштовх у долоню на телефонах, які це вміють */
const buzz = (ms: number) => void (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.vibrate?.(ms));
/** Реакція суперника, с: від дуже швидкої людини до звичайної */
const humanReaction = () => 0.2 + Math.round(Math.random() * 150) / 1000;
const fullTitle = (c: CatalogCar) => `${title(c)} (${c.generation})`;
const sec = (n: number | null) => (n === null ? "не досяг" : `${n.toFixed(2)}\u00a0с`);

type Phase = "idle" | "lights" | "running" | "done" | "foul" | "dnf";

interface Frame {
  t: number;
  /** Де зараз був би власний рекорд, м */
  ghost?: number;
  /** Скільки секунд тримають газ перед стартом */
  held?: number;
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
  /** Перший жовтий гравця: у «Вгадай свій час» повільніший суперник рушає раніше */
  tree: number;
  green: number;
  /** Реакція суперника, с */
  rival: number;
  lightsOn: number;
  /** Через скільки секунд після зеленого рушив гравець; null, поки стоїть */
  reaction: number | null;
  /** Коли гравець затиснув газ перед стартом, мс */
  held: number | null;
  raf: number;
  /** Водій суперника у вільному заїзді */
  drive: Drive | null;
  /** Особистий рекорд їде поруч рискою на смузі */
  ghost: Run | null;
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
  /** Зелений: від цієї миті спроба рахується, навіть якщо закрити сторінку */
  onGreen?: () => void;
  /** Одразу з режимом «Вгадай свій час» */
  bracket?: boolean;
  /** Виклик другу: обираєш лише своє авто, поруч їде таке саме, надсилається твій рекорд */
  challenge?: boolean;
  /** Ще одна дія поруч із результатом */
  extra?: ReactNode;
}

export function Race({ cars, mine, rival, locked = false, duel, rivalReaction, onResult, onGreen, bracket: startBracket = false, challenge = false, extra }: Props) {
  const pick = (...slugs: string[]) => slugs.map((s) => cars.find((c) => c.slug === s)).find(Boolean) ?? cars[0];
  const [a, setA] = useState(() => pick(mine, "bmw-3-series-f30-340i"));
  const [other, setB] = useState(() => pick(rival, "bmw-m3-e46-m3"));
  const b = challenge ? a : other;
  const [mode, setMode] = useState<Mode>("manual");
  const [sound, setSound] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lights, setLights] = useState(0);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [note, setNote] = useState("");
  const [finish, setFinish] = useState<{ reaction: number; rival: number; runs: Run[]; head: number; dial: number | null; before: number | null } | null>(null);
  const [own, setOwn] = useState(false);
  useEffect(() => setOwn(Boolean(duel && isMine(encodeDuel(duel, duel.result.quarterMile)))), [duel]);
  const [best, setBest] = useState<Duel | null>(null);
  const session = useRef<Session | null>(null);
  const audio = useRef<Mixer | null>(null);
  const arena = useRef<HTMLElement>(null);
  const starting = useRef(false);
  /** Коли скінчився заїзд, мс */
  const ended = useRef(0);
  const [garage, setGarage] = useState<0 | 1 | null>(null);
  const [intro, setIntro] = useState(false);
  const [noAudio, setNoAudio] = useState(false);

  const [tuning, setStages] = useState<readonly [Stage, Stage]>(duel ? [duel.stage, duel.stage] : [0, 0]);
  const stages = useMemo(() => (challenge ? ([tuning[0], tuning[0]] as const) : tuning), [challenge, tuning]);
  const stock = useMemo(() => [a, b], [a, b]);
  const pair = useMemo(() => stock.map((c, i) => tune(c, stages[i])), [stock, stages]);
  const shown = useMemo(() => frame ?? snapshot(pair.map((c) => new Run(c)), 0), [frame, pair]);
  const shiftPoints = useMemo(() => new Run(pair[0]).shiftPoints, [pair]);
  const manual = mode === "manual";
  const report = useRef({ onResult, onGreen });
  useEffect(() => {
    report.current = { onResult, onGreen };
  });
  useEffect(() => setBest(loadBest(a, stages[0])), [a, stages]);
  const ideal = useMemo(() => simulate(pair[0]).quarterMile, [pair]);
  const [bracketOn, setBracketOn] = useState(startBracket);
  /** null: щоразу інший водій */
  const [driver, setDriver] = useState<string | null>(null);
  const [drive, setDrive] = useState<Drive | null>(null);
  const [named, setNamed] = useState<number | null>(null);
  useEffect(() => setNamed(null), [pair]);
  const bracket = bracketOn && manual && !locked && !challenge;
  // Суперник перемикає ідеально, тож називає трохи зухвалий час: ця десята лишається гравцеві на помилки
  const rivalDial = useMemo(() => Math.round((simulate(pair[1]).quarterMile - 0.1) * 100) / 100, [pair]);
  // Підказка: власний рекорд на 402 м, а без нього ідеал моделі
  const dial = named ?? Math.floor((best ? best.result.quarterMile : ideal) * 20) / 20;
  /** На скільки секунд суперник стартує пізніше за гравця; менше нуля, якщо раніше */
  const head = bracket ? dial - rivalDial : 0;
  const busy = phase === "lights" || phase === "running";

  const end = useCallback((next: Phase) => {
    const s = session.current;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    // На фініші лишаємо час на відстріли після скидання газу
    s.sounds.forEach((x) => x.stop(next === "done" ? 0.35 : 0.12));
    if (next === "foul" || next === "dnf") s.crowd?.shout("foul", 0.9);
    s.crowd?.stop(next === "done" ? 6 : next === "foul" || next === "dnf" ? 4 : 0.3);
    session.current = null;
    duckRadio(false);
    setPhase(next);
  }, []);

  /** Заїзд без результату: фальстарт, здача або авто не доїхало. */
  const quit = useCallback((how: "foul" | "dnf") => {
    ended.current = performance.now();
    end(how);
    report.current.onResult?.(null, false);
  }, [end]);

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
    if (!locked && !challenge && localStorage.getItem("mode") === "auto") setMode("auto");
  }, [locked, challenge]);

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
    // Реванш їде з тим самим названим часом, навіть якщо рекорд змінився
    if (bracket) setNamed(dial);
    const begin = performance.now();
    const tree = begin + Math.max(0, -head) * 1000;
    // У виклику, дні й «Вгадай свій час» суперник без характеру: там усе має бути передбачувано
    const plan = chosen === "manual" && !locked && !bracket ? planDrive(driver, pair[1].gearbox.ratios.length) : null;
    const ready = { gear: -1, tick: 0 };
    setDrive(plan);
    const s: Session = {
      drive: plan,
      runs: pair.map((c, i) => new Run(c, i && chosen === "manual" ? (plan?.launch ?? duel?.launch) : 0)),
      // Суперник далі від мікрофона, щоб власний мотор було добре чути
      sounds: mixer ? pair.map((c, i) => new EngineSound(mixer, c.engine, i ? 0.6 : -0.1, i ? 0.2 : 1, stages[i])) : [],
      crowd: mixer && new CrowdSound(mixer),
      cheered: 0,
      lastGears: [0, 0],
      begin,
      tree,
      green: tree + LIGHTS * LIGHT_MS + Math.random() * MAX_PAUSE_MS,
      // На автоматі ніхто не реагує: порівнюємо самі авто
      rival: chosen === "auto" ? 0 : (duel?.reaction ?? rivalReaction ?? plan?.reaction ?? humanReaction()) + (chosen === "manual" ? head : 0),
      lightsOn: 0,
      reaction: chosen === "manual" ? null : 0,
      held: null,
      raf: 0,
      ghost: chosen === "manual" && best ? new Run(pair[0], best.launch) : null,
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
      const on = t >= 0 ? LIGHTS + 1 : Math.max(0, Math.min(LIGHTS, Math.floor((now - s.tree) / LIGHT_MS) + 1));
      if (on !== s.lightsOn) {
        s.lightsOn = on;
        setLights(on);
        if (mixer) beep(mixer, on > LIGHTS);
        if (on > LIGHTS) {
          setPhase("running");
          report.current.onGreen?.();
        }
      }
      s.runs.forEach((run, i) => {
        const offset = i === 0 ? s.reaction : s.rival;
        const moving = offset !== null && t >= offset && !run.finished;
        if (moving) while (!run.finished && run.state.tick * TICK < t - offset) {
          const ghost = i > 0 && duel;
          if (ghost && run.state.tick === ghost.shiftTicks[run.shiftTicks.length]) run.shiftUp();
          if (i > 0 && s.drive) stepDriver(run, s.drive, ready);
          else run.step(ghost ? false : i > 0 || chosen === "auto");
        }
        const revs = i === 0 && s.reaction === null && s.held !== null ? Math.min(1, (now - s.held) / 1000 / FULL_REV) * run.car.engine.redline : 0;
        if (!run.finished) s.sounds[i]?.update(revs ? { rpm: revs, shiftLeft: 0 } : run.state, moving || revs > 0);
        if (run.state.gear !== s.lastGears[i]) {
          s.lastGears[i] = run.state.gear;
          s.sounds[i]?.shift();
        }
      });
      const next = snapshot(s.runs, Math.max(0, t), [s.reaction ?? 0, s.rival]);
      const [own, other] = s.runs;
      if (s.reaction === null && s.held !== null) {
        next.held = (now - s.held) / 1000;
        next.cars[0].rpm = Math.min(1, next.held / FULL_REV) * pair[0].engine.redline;
      }
      if (s.ghost && best) {
        while (!s.ghost.finished && s.ghost.state.tick * TICK < t - best.reaction) {
          if (s.ghost.state.tick === best.shiftTicks[s.ghost.shiftTicks.length]) s.ghost.shiftUp();
          s.ghost.step(false);
        }
        next.ghost = s.ghost.state.x;
      }
      // Годинник зупиняється на власному фініші, а не чекає суперника
      if (own.finished) next.t = (s.reaction ?? 0) + own.result().quarterMile;
      else if (s.reaction === null ? t > NO_GAS : other.finished && t > s.rival + other.result().quarterMile + LEFT_BEHIND) return quit("dnf");
      s.runs.forEach((run, i) => run.finished && s.sounds[i]?.update({ rpm: next.cars[i].rpm, shiftLeft: 0 }, false));
      if (!calm) {
        rate = pace(next.cars[0].x, next.cars[1].x);
        if (t < -0.9) next.cars.forEach((c, i) => (c.burnout = c.x === 0 && pair[i].engine.fuel !== "electric"));
      }
      setFrame(next);
      const { x } = next.cars[0];
      s.crowd?.update(nearCrowd(x));
      if (s.cheered === 0 && x > 0.5) {
        s.cheered = 1;
        s.crowd?.shout("go", 0.65);
      } else if (s.cheered === 1 && x > PARTY - 40) {
        s.cheered = 2;
        s.crowd?.shout("win", 0.9);
      }
      if (!s.done && s.runs.every((r) => r.finished)) {
        // Результат одразу, а авто ще гальмують
        s.done = true;
        const [my, their] = [s.reaction ?? 0, s.rival].map((r, i) => r + s.runs[i].result().quarterMile);
        ended.current = now;
        setFinish({ reaction: s.reaction ?? 0, rival: s.rival, runs: s.runs, head: chosen === "manual" ? head : 0, dial: bracket && chosen === "manual" ? dial : null, before: best?.total ?? null });
        if (chosen === "manual" && (!best || my < best.total)) {
          const result = own.result();
          const ghost = { slug: a.slug, stage: stages[0], reaction: s.reaction ?? 0, shiftTicks: result.shiftTicks, launch: own.launch };
          saveBest(ghost, result.quarterMile);
          setBest({ ...ghost, result, total: my });
        }
        report.current.onResult?.(my, my < their);
        setPhase("done");
        duckRadio(false);
      }
      if (s.done && next.cars.every((c) => c.kmh <= 0)) end("done");
      else s.raf = requestAnimationFrame(loop);
    };
    s.raf = requestAnimationFrame(loop);
  }

  /** Одна кнопка: до зеленого тримаєш газ, відпускаєш і їдеш, далі передачі. Короткий дотик після зеленого теж старт. */
  const act = useCallback(() => {
    const s = session.current;
    if (!s || s.done || !manual) return;
    // «Газ» з'являється під тим самим пальцем, що й «Старт»: подвійний дотик не фальстарт
    if (performance.now() - s.begin < DOUBLE_TAP_MS) return;
    if (s.reaction === null) {
      if (s.held !== null) return;
      const now = performance.now();
      // Після зеленого тримати вже нема чого: старт одразу
      if (now >= s.green) s.reaction = Math.round(now - s.green) / 1000;
      else s.held = now;
      return;
    }
    const run = s.runs[0];
    if (run.finished || run.state.shiftLeft > 0 || run.state.gear >= run.car.gearbox.ratios.length - 1) return;
    setNote(shiftNote(run.state.rpm, run.shiftPoints[run.state.gear], run.car.engine.redline));
    run.shiftUp();
    buzz(18);
  }, [manual]);

  const release = useCallback(() => {
    const s = session.current;
    if (!s || s.held === null || s.reaction !== null) return;
    const now = performance.now();
    if (now < s.green) return quit("foul");
    // Рівно мілісекунди: так само реакція записується у виклик
    s.reaction = Math.round(now - s.green) / 1000;
    const launch = launchOf(s.runs[0].car as CatalogCar, (now - s.held) / 1000);
    s.runs[0].launch = launch;
    setNote(LAUNCH_NOTE[launch]);
    buzz(launch === 2 ? 40 : 18);
  }, [quit]);

  useEffect(() => {
    if (!busy || !manual) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
      e.preventDefault();
      if (e.type === "keyup") release();
      else if (!e.repeat) act();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    // Палець міг з'їхати з кнопки
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [busy, manual, act, release]);

  // На телефоні кнопка «Старт» нижче за трасу, а в заїзді дня над трасою ще заголовок
  useEffect(() => {
    if (phase !== "lights") return;
    if (locked || matchMedia("(height < 31.25rem)").matches) arena.current?.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: 0 });
  }, [phase, locked]);

  // Реванш пробілом. Без залежностей, щоб start завжди був свіжий
  useEffect(() => {
    if (phase !== "done" && phase !== "foul" && phase !== "dnf") return;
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

  // Старт на обертах рахується до старту, а не до передач
  const launched = useMemo(() => (finish ? simulate(pair[0], { launch: finish.runs[0].launch }).quarterMile : ideal), [finish, pair, ideal]);
  const dare = (time: number) => `Побий мої ${time.toFixed(2)} с на ${title(a)} ${a.generation}${stages[0] ? ` Stage ${stages[0]}` : ""}:`;
  // Перевірка проганяє фізику, тож не на кожен кадр
  const code = useMemo(() => (challenge && best?.slug === a.slug ? challengeCode(best, best.result.quarterMile, a) : null), [challenge, best, a]);
  const send = challenge && best && (
    code ? (
      <Share
        key={code}
        big
        path={`/race?d=${code}`}
        text={dare(best.total)}
        label={`Надіслати виклик: ${best.total.toFixed(2)} с`}
        copied="Скопійовано. Встав у чат другові"
        onShared={() => rememberSent(code)}
      />
    ) : (
      <p role="status" className="text-sm text-red-400">Цей рекорд не записався для виклику. Проїдь ще раз.</p>
    )
  );
  const award = finish && totals ? medalFor(totals[0] - ideal) : null;
  const runCode = finish && results ? encodeDuel({ slug: a.slug, stage: stages[0], reaction: finish.reaction, shiftTicks: results[0].shiftTicks, launch: finish.runs[0].launch }, results[0].quarterMile) : "";
  const held = best && medalFor(best.total - ideal);
  const racing = phase !== "idle";
  // Відповідь має сенс, лише коли виклик побито
  const answer = !duel || (totals && totals[0] < totals[1]);
  // В електромобіля одна передача: після старту лишається тільки тримати газ
  const idlePedal = shown.cars[0].kmh > 0 && pair[0].gearbox.ratios.length === 1;
  const pedal = idlePedal ? "Газ до підлоги" : shown.cars[0].kmh > 0 ? "Передача ↑" : shown.held !== undefined ? (lights > LIGHTS ? "Відпускай!" : "Тримай…") : lights > LIGHTS ? "Газ!" : "Тримай газ";
  // Проїхати швидше за названий час не можна: інакше всі називали б повільніший
  const breakout = Boolean(finish && results && finish.dial !== null && results[0].quarterMile < finish.dial - 0.0005);
  const won = totals && totals[0] < totals[1] && !breakout;

  return (
    <>
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center gap-2 phone:gap-1.5 ${racing ? "phone:hidden" : ""}`}>
        {!locked && !challenge && <div role="group" aria-label="Коробка" className="flex gap-2 phone:gap-1.5">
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
        {!locked && !challenge && manual && !racing && <button aria-pressed={bracketOn} onClick={() => setBracketOn(!bracketOn)} className="chip">Вгадай свій час</button>}
        <button disabled={busy} onClick={() => setIntro(true)} aria-label="Як грати" className="chip disabled:opacity-60"><span className="phone:hidden">Як грати</span><span aria-hidden className="hidden font-bold phone:inline">?</span></button>
      </div>

      {!racing && bracket && (
        <div className="mx-auto w-full max-w-xl space-y-2 rounded-2xl bg-panel p-4 text-center phone:p-3">
          <div className="flex items-center justify-center gap-4">
            <button aria-label="Менше на 0.05 с" disabled={dial < ideal - 0.2} onClick={() => setNamed(Math.round((dial - 0.05) * 100) / 100)} className="chip size-11 text-xl disabled:opacity-40">−</button>
            <output className="display text-4xl tabular-nums">{dial.toFixed(2)}&nbsp;с</output>
            <button aria-label="Більше на 0.05 с" disabled={dial > ideal + 3} onClick={() => setNamed(Math.round((dial + 0.05) * 100) / 100)} className="chip size-11 text-xl disabled:opacity-40">+</button>
          </div>
          <p className="text-balance text-sm text-muted">
            За скільки проїдеш 402 м без реакції? Суперник назвав {rivalDial.toFixed(2)}&nbsp;с, тож {Math.abs(head) < 0.005 ? "стартуєте разом" : head > 0 ? `у тебе фора ${head.toFixed(2)} с` : `у нього фора ${(-head).toFixed(2)} с`}. Проїдеш швидше за названий час, програєш.
          </p>
        </div>
      )}

      {!racing && challenge && (
        <div className="rounded-2xl border border-accent/60 bg-panel p-4 text-center sm:p-6">
          <h1 className="display text-3xl sm:text-5xl">Виклик другу</h1>
          <p className="mx-auto mt-2 max-w-xl text-balance text-muted">
            Обери авто й проїдь 402&nbsp;м якнайкраще. Друг отримає посилання й поїде на такому самому авто проти запису твого найкращого заїзду.
          </p>
          <button onClick={() => start()} className="cta mt-4 px-16 py-4 text-2xl phone:hidden">Старт</button>
          {best && <div className="mt-4">{send}</div>}
        </div>
      )}

      {!racing && duel && (
        <div className="rounded-2xl border border-accent/60 bg-panel p-4 text-center sm:p-6">
          <h1 className="display text-3xl sm:text-5xl">{own ? "Твій виклик" : "Виклик: побий"} {duel.total.toFixed(2)}&nbsp;с</h1>
          {own && <p className="mt-2 font-semibold">Це посилання для друга. Але можна й спробувати побити власний час.</p>}
          <p className="mt-2 text-balance text-muted">
            Авто однакові, тож вирішують старт і передачі. У записі: реакція {duel.reaction.toFixed(2)}&nbsp;с, 402 м за {duel.result.quarterMile.toFixed(2)}&nbsp;с.
          </p>
          <button onClick={() => start()} className="cta mt-4 px-16 py-4 text-2xl phone:hidden">Старт</button>
        </div>
      )}

      {!racing && (
        <>
          <div className={`relative grid gap-4 ${challenge ? "mx-auto max-w-xl" : "md:grid-cols-2 flat:grid-cols-2"}`}>
            {(challenge ? [a] : stock).map((car, i) => (
              <CarCard key={i} locked={locked} car={car} stage={stages[i]} onStage={(s) => setStages(i ? [stages[0], s] : [s, stages[1]])} label={i ? (duel ? "Запис суперника" : "Суперник") : "Твоє авто"} color={COLORS[i]} onChange={() => setGarage(i as 0 | 1)} />
            ))}
            {!challenge && <span aria-hidden className="display pointer-events-none absolute left-1/2 top-[38%] hidden -translate-x-1/2 text-6xl drop-shadow-[0_4px_16px_#000] md:block">VS</span>}
          </div>
          {best && held && manual && !challenge && (
            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-sm tabular-nums">
              <span>Твій рекорд: <b>{best.total.toFixed(2)}&nbsp;с</b> {held.medal?.icon}{held.next && <span className="text-muted"> до {held.next.goal} {held.next.gap.toFixed(2)}&nbsp;с</span>}</span>
              {!locked && <Link href={`/race?d=${encodeDuel(best, best.result.quarterMile)}`} className="chip">Проти свого привида</Link>}
            </p>
          )}
          {!locked && !challenge && manual && !bracket && (
            <div className="space-y-2 text-center">
              <div role="group" aria-label="Хто за кермом суперника" className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-sm text-muted phone:w-full">За кермом суперника:</span>
                {[null, ...DRIVERS].map((d) => (
                  <button key={d?.id ?? "any"} aria-pressed={driver === (d?.id ?? null)} onClick={() => setDriver(d?.id ?? null)} className="chip">{d?.name ?? "Хтось"}</button>
                ))}
              </div>
              <p className="text-sm text-muted">{DRIVERS.find((d) => d.id === driver)?.about ?? "щоразу інший водій"}</p>
            </div>
          )}
          <div className="flex flex-col items-center gap-3 pt-2 phone:hidden">
            {!duel && !challenge && <button onClick={() => start()} className="cta px-16 py-4 text-2xl">Старт</button>}
            {manual && <p className="text-center text-sm text-muted pointer-coarse:hidden">Пробіл, ↑ або велика кнопка: газ на зелений, далі передачі</p>}
          </div>
        </>
      )}

      {racing && (
        <section ref={arena} className="overflow-hidden rounded-2xl bg-panel">
          <div className="relative">
            <Track cars={pair} state={shown.cars} stages={stages} colors={COLORS} confetti={Boolean(finish) && (won || !manual)} />
            {phase === "done" && totals && gap < PHOTO_FINISH && <span aria-hidden className="photo-flash pointer-events-none absolute inset-0 bg-white" />}
            {phase === "done" && totals && (
              <p aria-hidden className="display verdict-in pointer-events-none absolute right-4 top-14 text-right text-4xl uppercase leading-none drop-shadow-[0_3px_12px_#000] sm:right-6 sm:text-6xl flat:top-3 flat:text-4xl">
                {gap < PHOTO_FINISH && <span className="mb-1 block text-xl text-white sm:text-3xl">Фотофініш!</span>}
                {breakout ? "Зашвидко" : gap < 0.005 ? "Нічия" : won ? "Перемога" : manual ? "Поразка" : "Другий"}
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
              {shown.ghost !== undefined && <span title="Твій рекорд" className="absolute -top-1 bottom-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${Math.min(1, shown.ghost / QUARTER_MILE) * 100}%` }} />}
            </div>
          </div>

          <div className="space-y-4 p-4 sm:p-5 phone:space-y-2 phone:py-3 flat:py-2">
            {manual && busy && shown.cars[0].x === 0 ? <RevBar held={shown.held ?? 0} zone={revZone(a)} /> : manual && <ShiftLights rpm={shown.cars[0].rpm} shiftAt={shiftPoints[shown.cars[0].gear - 1] ?? Infinity} moving={phase === "running" && shown.cars[0].kmh > 0} />}
            <div className="grid grid-cols-2 items-center gap-4 md:grid-cols-[1fr_1.3fr_1fr] phone:gap-y-2 flat:grid-cols-[1fr_1.3fr_1fr]">
              {pair.map((car, i) => (
                <div key={i} className={`min-w-0 text-center ${i ? "md:order-3 flat:order-3" : ""}`}>
                  <Gauge {...shown.cars[i]} redline={car.engine.redline} gears={car.gearbox.ratios.length} color={COLORS[i]} />
                  <p className="truncate text-sm font-semibold flat:hidden">{title(car)}</p>
                  {/* Порожнє місце зліва тримає прилади на одній висоті */}
                  {drive && (
                    <p data-driver={i || undefined} className="min-h-10 text-balance text-sm leading-5 text-muted flat:hidden">
                      {i === 1 && (phase === "done" && gap >= 0.005 ? <>{drive.driver.name}: <i>«{won ? drive.driver.lost : drive.driver.won}»</i></> : `За кермом ${drive.driver.name}`)}
                    </p>
                  )}
                </div>
              ))}
              <div className="relative order-first col-span-2 flex flex-col items-center gap-2 sm:min-h-48 text-center md:order-2 md:col-span-1 phone:min-h-0 phone:gap-1.5 flat:order-2 flat:col-span-1">
                {/* Інші налаштування на телефоні під час заїзду сховані */}
                {!noAudio && (
                  <button onClick={() => setSound(!sound)} aria-label={sound ? "Вимкнути звук заїзду" : "Увімкнути звук заїзду"} className="absolute left-0 top-0.5 hidden size-11 place-items-center rounded-full border border-line phone:grid">
                    <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-2"><path d={`M4 9v6h4l5 4V5L8 9z${sound ? "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" : "M16.5 9.5l5 5M21.5 9.5l-5 5"}`} /></svg>
                  </button>
                )}
                {phase === "running" && manual && (
                  <button onClick={() => quit("dnf")} className="chip absolute right-0 top-1">Здатися</button>
                )}
                <span className="display text-5xl tabular-nums">{(totals ? totals[0] : shown.t).toFixed(2)}</span>
                <span aria-live="polite" className="min-h-12 text-balance font-semibold phone:min-h-6">
                  {phase === "foul" && "Фальстарт! Дочекайся зеленого."}
                  {phase === "dnf" && "Не доїхали. Наступного разу пощастить!"}
                  {phase === "lights" && lights === 0 && head < 0 && "Суперник повільніший і рушає першим. Чекай на свій світлофор"}
                  {phase === "running" && note}
                  {phase === "done" &&
                    totals &&
                    (breakout && finish && results ? `Зашвидко! Названо ${finish.dial!.toFixed(2)}, проїхано ${results[0].quarterMile.toFixed(2)} с` : gap < 0.005 ? "Нічия!" : duel ? `${won ? "Виклик побито" : "Запис швидший"}: ${totals[0].toFixed(2)} проти ${totals[1].toFixed(2)} с` : `${won ? "Перемога" : manual ? "Поразка" : "Перемога суперника"}: ${fullTitle(won ? a : b)}, відрив ${gap.toFixed(2)} с`)}
                </span>
                {busy && manual && (
                  <button onPointerDown={act} className="cta w-full max-w-80 touch-manipulation select-none py-5 text-2xl aria-disabled:opacity-50 phone:hidden" aria-disabled={idlePedal}>
                    {pedal}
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
                      402 м за {results[0].quarterMile.toFixed(2)}&nbsp;с. Втрачено: старт {Math.max(0, finish.reaction + launched - ideal).toFixed(2)}&nbsp;с, передачі {Math.max(0, results[0].quarterMile - launched).toFixed(2)}&nbsp;с
                    </p>
                    <p role="status" className="text-sm font-semibold tabular-nums">
                      {finish.before === null ? "Перший рекорд на цьому авто" : totals[0] < finish.before ? `Новий рекорд! Було ${finish.before.toFixed(2)} с` : `Твій рекорд: ${finish.before.toFixed(2)} с`}
                      {`. ${award?.medal ? `${award.medal.icon} ${award.medal.name}` : "Без медалі"}${award?.next ? `, до ${award.next.goal} ${award.next.gap.toFixed(2)} с` : ""}`}
                    </p>
                    {challenge ? send : answer ? (
                      <Share
                        key={totals[0]}
                        path={`/race?d=${runCode}`}
                        text={dare(totals[0])}
                        label={duel ? "Відповісти на виклик" : "Кинути виклик"}
                        onShared={() => rememberSent(runCode)}
                      />
                    ) : (
                      <p className="text-sm text-muted">Побий {duel!.total.toFixed(2)}&nbsp;с, щоб відповісти на виклик</p>
                    )}
                  </>
                )}
                {!busy && extra}
                {!busy && <p className="hidden text-xs text-muted sm:block pointer-coarse:hidden">Пробіл: реванш</p>}
              </div>
            </div>
          </div>
        </section>
      )}

      {phase === "done" && results && finish && (
        <section className="grid gap-6 rounded-2xl bg-panel p-4 sm:p-5 md:grid-cols-2">
          <SpeedChart cars={pair} shifts={results.map((r) => r.shiftTicks)} launches={finish.runs.map((r) => r.launch)} colors={COLORS} names={pair.map(fullTitle)} />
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
              {manual && <tr><td>Реакція</td><td>{sec(finish.reaction)}</td><td>{sec(finish.rival - finish.head)}</td></tr>}
              {manual && totals && <tr><td>Разом із реакцією</td>{totals.map((t, i) => <td key={i}>{sec(i ? t - finish.head : t)}</td>)}</tr>}
              {finish.dial !== null && <tr><td>Названий час</td><td>{sec(finish.dial)}</td><td>{sec(rivalDial)}</td></tr>}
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
          {busy && <button onPointerDown={act} className="cta h-full flex-1 touch-manipulation select-none text-2xl aria-disabled:opacity-50" aria-disabled={idlePedal}>{pedal}</button>}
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
          manualOnly={locked || challenge}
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
