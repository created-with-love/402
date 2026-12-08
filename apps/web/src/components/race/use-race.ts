import { type CatalogCar, type Duel, QUARTER_MILE, Run, type Stage, TICK, type Weather } from "@402/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveBest } from "@/lib/best";
import { nearCrowd, nearStage, pace, PARTY } from "@/lib/coast";
import { beep, CrowdSound, EngineSound, PartyMusic } from "@/lib/engine-sound";
import { FULL_REV, launchOf } from "@/lib/launch";
import { type Look, loudness } from "@/lib/look";
import { type Finish, type Frame, gradeShift, type Hit, isElectric, LAUNCH_NOTES, LIGHT_MS, LIGHTS, type Note, type Phase, type Session, snapshot } from "@/lib/race-session";
import { type Drive, planDrive, stepDriver } from "@/lib/rivals";
import type { Mode } from "../start-dialog";
import { useRaceAudio } from "./use-race-audio";

/** Пауза перед зеленим щоразу інша, інакше старт можна вивчити напам'ять */
const MAX_PAUSE_MS = 1200;
const DOUBLE_TAP_MS = 400;
/** Заїзд із підказками чекає на третьому жовтому, доки гравець не затисне газ, а тоді ще стільки до зеленого */
const COACH_HOLD_MS = 1300;
const COACH_JITTER_MS = 350;
/** Без газу після зеленого або далеко позаду суперника заїзд закінчується сам, с */
const NO_GAS = 6;
const LEFT_BEHIND = 15;

/** Поштовх у долоню на телефонах, які це вміють */
const buzz = (ms: number) => void (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.vibrate?.(ms));
/** Реакція суперника, с: від дуже швидкої людини до звичайної */
const humanReaction = () => 0.2 + Math.round(Math.random() * 150) / 1000;

interface Options {
  car: CatalogCar;
  /** Обидва авто вже з тюнінгом */
  pair: CatalogCar[];
  stages: readonly [Stage, Stage];
  looks: readonly (Look | null)[];
  /** Суперник повторює записаний заїзд */
  duel?: Duel;
  rivalReaction?: number;
  sound: boolean;
  manual: boolean;
  onBest: (best: Duel) => void;
  onResult?: (total: number | null, won: boolean) => void;
  onGreen?: () => void;
}

/** Усе, що вирішено до старту й не міняється під час заїзду. */
export interface Plan {
  mode: Mode;
  weather: Weather;
  coach: boolean;
  best: Duel | null;
  /** Названий час і фора у «Вгадай свій час» */
  dial: number | null;
  lead: number;
  /** undefined: суперник без характеру, null: випадковий водій */
  driver: string | null | undefined;
  /** Звук завантажено, заїзд починається */
  onReady: () => void;
}

/** Рушій заїзду: світлофор, фізика обох авто, звук, ввід гравця й результат. */
export function useRace({ car, pair, stages, looks, duel, rivalReaction, sound, manual, onBest, onResult, onGreen }: Options) {
  const { mixer: audio, party, noAudio, prepare, close } = useRaceAudio(sound);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lights, setLights] = useState(0);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [hit, setHit] = useState<Hit | null>(null);
  const [coaching, setCoaching] = useState(false);
  const [drive, setDrive] = useState<Drive | null>(null);
  const [video, setVideo] = useState(false);
  const session = useRef<Session | null>(null);
  const starting = useRef(false);
  /** Кнопка або клавіша газу зараз натиснута */
  const down = useRef(false);
  /** Коли скінчився заїзд, мс */
  const ended = useRef(0);
  const busy = phase === "lights" || phase === "running";

  const report = useRef({ onResult, onGreen });
  useEffect(() => {
    report.current = { onResult, onGreen };
  });

  const end = useCallback((next: Phase) => {
    const s = session.current;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    // На фініші лишаємо час на відстріли після скидання газу
    s.sounds.forEach((x) => x.stop(next === "done" ? 0.35 : 0.12));
    if (next === "foul" || next === "dnf") s.crowd?.shout("foul", 0.9);
    s.crowd?.stop(next === "done" ? 6 : next === "foul" || next === "dnf" ? 4 : 0.3);
    session.current = null;
    // Доїхали до вечірки: музика грає далі
    if (next !== "done") party.current?.stop();
    setPhase(next);
  }, [party]);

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
        cancelAnimationFrame(s.raf);
        s.sounds.forEach((x) => x.stop());
        s.crowd?.stop(0.1);
      }
      close();
      session.current = null;
    },
    [close],
  );

  // Ролик фінішу має свій звук
  useEffect(() => party.current?.update(video ? 0 : 1, 0.3), [video, party]);

  function reset() {
    end("idle");
    party.current?.stop();
    party.current = null;
    setPhase("idle");
    setFrame(null);
    setFinish(null);
    setNote(null);
    setHit(null);
    setVideo(false);
    setLights(0);
  }

  /** Заїзд уже йде або саме вантажиться звук */
  const blocked = () => Boolean(session.current && !session.current.done) || starting.current;

  async function start(plan: Plan) {
    if (blocked()) return;
    const { weather, best, coach, dial, lead } = plan;
    const byHand = plan.mode === "manual";
    setCoaching(coach);
    starting.current = true;
    await prepare(pair);
    starting.current = false;
    end("idle");
    const mixer = audio.current;
    void mixer?.ctx.resume();

    reset();
    plan.onReady();
    party.current = mixer && new PartyMusic(mixer);
    const begin = performance.now();
    const tree = begin + Math.max(0, -lead) * 1000;
    const rivalDrive = plan.driver === undefined ? null : planDrive(plan.driver, pair[1].gearbox.ratios.length);
    const ready = { gear: -1, tick: 0 };
    setDrive(rivalDrive);
    const s: Session = {
      manual: byHand,
      drive: rivalDrive,
      runs: pair.map((c, i) => new Run(c, i && byHand ? (rivalDrive?.launch ?? duel?.launch) : 0, weather)),
      // Суперник далі від мікрофона, щоб власний мотор було добре чути
      sounds: mixer ? pair.map((c, i) => new EngineSound(mixer, c.engine, i ? 0.6 : -0.1, i ? 0.2 : 1, loudness(looks[i], stages[i]))) : [],
      crowd: mixer && new CrowdSound(mixer),
      cheered: 0,
      lastGears: [0, 0],
      begin,
      tree,
      green: tree + LIGHTS * LIGHT_MS + Math.random() * MAX_PAUSE_MS,
      // На автоматі ніхто не реагує: порівнюємо самі авто
      rival: byHand ? (duel?.reaction ?? rivalReaction ?? rivalDrive?.reaction ?? humanReaction()) + lead : 0,
      lightsOn: 0,
      reaction: byHand ? null : 0,
      held: null,
      raf: 0,
      ghost: byHand && best ? new Run(pair[0], best.launch, weather) : null,
      done: false,
      coach,
      jitter: Math.random() * COACH_JITTER_MS,
      combo: 0,
      perfect: 0,
    };
    session.current = s;
    down.current = false;
    setPhase("lights");

    /** Світлофор: повертає секунди від зеленого, до нього менше нуля. */
    const tickLights = (now: number) => {
      const third = s.tree + (LIGHTS - 1) * LIGHT_MS;
      // Газ затиснуто ще до того, як його почали рахувати: палець уже на кнопці, тож рахуємо звідси
      if (down.current && s.held === null && s.reaction === null && now < s.green && now - s.begin >= DOUBLE_TAP_MS && (!s.coach || now >= third)) s.held = now;
      if (s.coach && s.held === null && s.reaction === null && now < s.green && now >= third) s.green = now + COACH_HOLD_MS + s.jitter;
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
      return t;
    };

    /** Фізика наздоганяє годинник кроками по мілісекунді. */
    const advance = (now: number, t: number) =>
      s.runs.forEach((run, i) => {
        const offset = i === 0 ? s.reaction : s.rival;
        const moving = offset !== null && t >= offset && !run.finished;
        if (moving) while (!run.finished && run.state.tick * TICK < t - offset) {
          const ghost = i > 0 && duel;
          if (ghost && run.state.tick === ghost.shiftTicks[run.shiftTicks.length]) run.shiftUp();
          if (i > 0 && s.drive) stepDriver(run, s.drive, ready);
          else run.step(ghost ? false : i > 0 || !byHand);
        }
        const revs = i === 0 && s.reaction === null && s.held !== null ? Math.min(1, (now - s.held) / 1000 / FULL_REV) * run.car.engine.redline : 0;
        if (!run.finished) s.sounds[i]?.update(revs ? { rpm: revs, shiftLeft: 0 } : run.state, moving || revs > 0);
        if (run.state.gear !== s.lastGears[i]) {
          s.lastGears[i] = run.state.gear;
          s.sounds[i]?.shift();
        }
      });

    const cheer = (x: number) => {
      s.crowd?.update(nearCrowd(x));
      if (x > QUARTER_MILE - 15) party.current?.update(nearStage(x));
      if (s.cheered === 0 && x > 0.5) {
        s.cheered = 1;
        s.crowd?.shout("go", 0.65);
      } else if (s.cheered === 1 && x > PARTY - 40) {
        s.cheered = 2;
        s.crowd?.shout("win", 0.9);
      }
    };

    /** Результат одразу, а авто ще гальмують. */
    const complete = (now: number) => {
      s.done = true;
      const reaction = s.reaction ?? 0;
      const [my, their] = [reaction, s.rival].map((r, i) => r + s.runs[i].result().quarterMile);
      ended.current = now;
      setFinish({ reaction, rival: s.rival, runs: s.runs, head: byHand ? lead : 0, dial, before: best?.total ?? null, perfect: s.perfect });
      if (byHand) localStorage.setItem("coached", "1");
      if (byHand && (!best || my < best.total)) {
        const result = s.runs[0].result();
        const ghost = { slug: car.slug, stage: stages[0], reaction, shiftTicks: result.shiftTicks, launch: s.runs[0].launch, weather };
        saveBest(ghost, result.quarterMile);
        onBest({ ...ghost, result, total: my });
      }
      report.current.onResult?.(my, my < their);
      setPhase("done");
    };

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    let rate = 1;
    const loop = (now: number) => {
      // Сповільнення біля фінішу: старт відсувається вперед, тож годинник заїзду йде повільніше
      s.green += Math.max(0, now - last) * (1 - rate);
      last = now;
      const t = tickLights(now);
      advance(now, t);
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
        // У заїзді з підказками світлофор може чекати довго, а дим має розійтися
        if (t < -0.9 && now - s.begin < 2500) next.cars.forEach((c, i) => (c.burnout = c.x === 0 && !isElectric(pair[i])));
      }
      setFrame(next);
      cheer(next.cars[0].x);
      if (!s.done && s.runs.every((r) => r.finished)) complete(now);
      if (s.done && next.cars.every((c) => c.kmh <= 0)) end("done");
      else s.raf = requestAnimationFrame(loop);
    };
    s.raf = requestAnimationFrame(loop);
  }

  const celebrate = useCallback((s: Session, kind: Hit["kind"]) => {
    s.combo++;
    setHit({ n: performance.now(), combo: s.combo, kind });
    // На довгій серії озивається натовп
    if (s.combo === 3 || s.combo === 5) s.crowd?.shout("go", 0.6);
    buzz(40);
  }, []);

  /** Одна кнопка: до зеленого тримаєш газ, відпускаєш і їдеш, далі передачі. Короткий дотик після зеленого теж старт. */
  const press = useCallback(() => {
    const s = session.current;
    if (!s || s.done || !s.manual) return;
    down.current = true;
    // «Газ» з'являється під тим самим пальцем, що й «Старт»: подвійний дотик не фальстарт
    if (performance.now() - s.begin < DOUBLE_TAP_MS) return;
    if (s.reaction === null) {
      if (s.held !== null) return;
      const now = performance.now();
      // Після зеленого тримати вже нема чого: старт одразу
      if (now >= s.green) s.reaction = Math.round(now - s.green) / 1000;
      else if (s.coach && now < s.tree + (LIGHTS - 1) * LIGHT_MS) return;
      else s.held = now;
      setNote(null);
      return;
    }
    const run = s.runs[0];
    if (run.finished || run.state.shiftLeft > 0 || run.state.gear >= run.car.gearbox.ratios.length - 1) return;
    const grade = gradeShift(run.state.rpm, run.shiftPoints[run.state.gear], run.car.engine.redline);
    setNote(grade);
    run.shiftUp();
    if (grade !== "perfect") {
      s.combo = 0;
      setHit(null);
      return buzz(18);
    }
    s.perfect++;
    celebrate(s, "shift");
  }, [celebrate]);

  const release = useCallback(() => {
    down.current = false;
    const s = session.current;
    if (!s || s.held === null || s.reaction !== null) return;
    const now = performance.now();
    if (now < s.green) {
      if (!s.coach) return quit("foul");
      s.held = null;
      return setNote("jumped");
    }
    // Рівно мілісекунди: так само реакція записується у виклик
    s.reaction = Math.round(now - s.green) / 1000;
    const launch = launchOf(s.runs[0].car as CatalogCar, (now - s.held) / 1000, s.runs[0].weather);
    s.runs[0].launch = launch;
    setNote(LAUNCH_NOTES[launch]);
    if (launch === 2) celebrate(s, "launch");
    else buzz(18);
  }, [quit, celebrate]);

  useEffect(() => {
    if (!busy || !manual) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
      e.preventDefault();
      if (e.type === "keyup") release();
      else if (!e.repeat) press();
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
  }, [busy, manual, press, release]);

  return {
    phase, busy, lights, frame, note, finish, hit, coaching, drive, noAudio, ended, video,
    blocked, start, reset, press, quit,
    openVideo: () => {
      end("done");
      setVideo(true);
    },
    closeVideo: () => setVideo(false),
  };
}
export type RaceState = ReturnType<typeof useRace>;
