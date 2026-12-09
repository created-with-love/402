"use client";

import { type CatalogCar, type Duel, encodeDuel, Run, simulate, type Weather } from "@402/core";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { loadBest, medalFor } from "@/lib/best";
import { challengeCode, isMine, rememberSent } from "@/lib/challenge";
import type { Side } from "@/lib/choice";
import { type Look, lookParam } from "@/lib/look";
import { carThumb } from "@/lib/photos";
import { PHOTO_FINISH, scoreOf, snapshot } from "@/lib/race-session";
import { rollWeather, SKIES, skyLabel } from "@/lib/weather";
import { FinishVideo } from "../finish-video";
import { Garage } from "../garage";
import { useTr } from "../i18n";
import { Intro } from "../intro";
import { Share } from "../share";
import { type Mode, StartDialog } from "../start-dialog";
import { Summary } from "../summary";
import { WeatherPicker } from "../weather-picker";
import { Arena } from "./arena";
import { isIdlePedal, pedalText } from "./cues";
import { BestLine, ChallengeBanner, DuelBanner, Lineup } from "./lobby";
import { Results } from "./results";
import { DialIn, DriverPicker, RideOptions } from "./ride-options";
import { Status } from "./status";
import { useGrid } from "./use-grid";
import { useRace } from "./use-race";
import { VOLUME } from "./use-race-audio";
import { useSky } from "./use-sky";

const COLORS = ["var(--car-a)", "var(--car-b)"] as const;
/** Скільки після фінішу пробіл ще не запускає реванш: гравець міг тиснути передачу */
const REMATCH_MS = 800;

interface Props {
  cars: CatalogCar[];
  mine: string;
  rival: string;
  /** Авто задані й лише механіка: дуель або заїзд дня */
  locked?: boolean;
  /** Суперник повторює записаний заїзд */
  duel?: Duel;
  rivalReaction?: number;
  /** Погода дня; у дуелі вона записана у виклику, у вільному заїзді її обирають */
  weather?: Weather;
  /** total: реакція разом із 402 м, null на фальстарті */
  onResult?: (total: number | null, won: boolean) => void;
  /** Зелений: від цієї миті спроба рахується, навіть якщо закрити сторінку */
  onGreen?: () => void;
  /** Одразу з режимом «Вгадай свій час» */
  bracket?: boolean;
  /** Виклик другу: обираєш лише своє авто, поруч їде таке саме, надсилається твій рекорд */
  challenge?: boolean;
  /** Власний вигляд мого авто й авто суперника, з посилання */
  looks?: readonly [Look | null, Look | null];
  /** Минулий вибір із cookie: сервер одразу малює ті самі авто, що й клієнт */
  saved?: readonly [Side | null, Side | null];
  /** Ще одна дія поруч із результатом */
  extra?: ReactNode;
}

/** Сторінка заїзду: вибір до старту, сам заїзд і підсумок. Рушій лежить у use-race. */
export function Race({ cars, mine, rival, locked = false, duel, rivalReaction, weather: fixedSky = duel?.weather, onResult, onGreen, bracket: startBracket = false, challenge = false, looks: given, saved, extra }: Props) {
  const tr = useTr();
  const grid = useGrid({ cars, mine, rival, locked, challenge, duel, looks: given, saved });
  const { a, b, pair, stages, looks } = grid;
  const sky = useSky(fixedSky, locked);
  const { weather } = sky;
  const fixedRide = locked || challenge;

  const [mode, setMode] = useState<Mode>("manual");
  const manual = mode === "manual";
  useEffect(() => {
    if (!fixedRide && localStorage.getItem("mode") === "auto") setMode("auto");
  }, [fixedRide]);

  const [best, setBest] = useState<Duel | null>(null);
  useEffect(() => setBest(loadBest(a, stages[0], weather)), [a, stages, weather]);

  const [own, setOwn] = useState(false);
  useEffect(() => {
    if (!duel) return setOwn(false);
    const code = encodeDuel(duel, duel.result.quarterMile);
    const record = loadBest(a, duel.stage, duel.weather ?? "clear");
    setOwn(isMine(code) || Boolean(record && encodeDuel(record, record.result.quarterMile) === code));
    // Лише під час відкриття: новий рекорд не робить привида чужим
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel]);

  const [bracketOn, setBracketOn] = useState(startBracket);
  const bracket = bracketOn && manual && !fixedRide;
  const [named, setNamed] = useState<number | null>(null);
  useEffect(() => setNamed(null), [pair, weather]);
  const ideal = useMemo(() => simulate(pair[0], { weather }).quarterMile, [pair, weather]);
  // Суперник перемикає ідеально, тож називає трохи зухвалий час: ця десята лишається гравцеві на помилки
  const rivalDial = useMemo(() => Math.round((simulate(pair[1], { weather }).quarterMile - 0.1) * 100) / 100, [pair, weather]);
  // Підказка: власний рекорд на 402 м, а без нього ідеал моделі
  const dial = named ?? Math.floor((best ? best.result.quarterMile : ideal) * 20) / 20;
  /** На скільки секунд суперник стартує пізніше за гравця; менше нуля, якщо раніше */
  const head = bracket ? dial - rivalDial : 0;

  /** null: щоразу інший водій */
  const [driver, setDriver] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const [ask, setAsk] = useState(false);
  const [intro, setIntro] = useState(false);
  const [garage, setGarage] = useState<0 | 1 | null>(null);
  const arena = useRef<HTMLElement>(null);

  const race = useRace({ car: a, pair, stages, looks, duel, rivalReaction, sound, manual, onBest: setBest, onResult, onGreen });
  const { phase, busy, lights, finish, noAudio, ended } = race;
  const racing = phase !== "idle";

  async function start(train = false) {
    if (race.blocked()) return;
    const chosen: Mode = train ? "manual" : mode;
    // Заїзд із підказками завжди звичайний
    const dialed = bracket && !train;
    if (train) setBracketOn(false);
    // Названий час рахувався для погоди, що вже випала
    const today = fixedSky ?? (train ? "clear" : sky.choice !== "random" ? sky.choice : dialed ? weather : rollWeather());
    setAsk(false);
    setMode(chosen);
    if (!fixedRide) localStorage.setItem("mode", chosen);
    await race.start({
      mode: chosen,
      weather: today,
      // Світлофор «Вгадай свій час» зсунутий для суперника, чекати там не можна
      coach: chosen === "manual" && !dialed && (train || !localStorage.getItem("coached")),
      best: today === weather ? best : loadBest(a, stages[0], today),
      dial: dialed ? dial : null,
      lead: dialed ? head : 0,
      // У виклику, дні й «Вгадай свій час» суперник без характеру: там усе має бути передбачувано
      driver: chosen === "manual" && !locked && !dialed ? driver : undefined,
      onReady: () => {
        sky.setWeather(today);
        // Реванш їде з тим самим названим часом, навіть якщо рекорд змінився
        if (dialed) setNamed(dial);
      },
    });
  }

  /** З гаража спершу питаємо, як їдемо; у виклику й дні режим один. */
  const launch = () => {
    if (fixedRide) return void start();
    // Тренування їде за ясної погоди, а вікно має показати обрану
    sky.reroll();
    setAsk(true);
  };

  // Мініатюри гаража заздалегідь, інакше вони вискакують просто під час гортання
  useEffect(() => {
    if (locked) return;
    const timer = setTimeout(() => {
      for (const src of new Map(cars.map((c) => [`${c.make} ${c.model}`, carThumb(c)])).values()) if (src) new Image().src = src;
    }, 800);
    return () => clearTimeout(timer);
  }, [cars, locked]);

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

  const shown = useMemo(() => race.frame ?? snapshot(pair.map((c) => new Run(c)), 0), [race.frame, pair]);
  const shiftPoints = useMemo(() => new Run(pair[0]).shiftPoints, [pair]);
  const score = useMemo(() => finish && scoreOf(finish), [finish]);
  const pedal = tr(...pedalText(shown, lights, pair[0]));
  const idlePedal = isIdlePedal(shown, pair[0]);
  // Старт на обертах рахується до старту, а не до передач
  const launched = useMemo(() => (finish ? simulate(pair[0], { launch: finish.runs[0].launch, weather }).quarterMile : ideal), [finish, pair, ideal, weather]);
  const award = score && medalFor(score.totals[0] - ideal);

  // Перевірка проганяє фізику, тож не на кожен кадр
  const code = useMemo(() => (challenge && best?.slug === a.slug ? challengeCode(best, best.result.quarterMile, a) : null), [challenge, best, a]);
  // Друг побачить твою машину такою, як у гаражі
  const withLook = looks[0] ? `&l=${lookParam({ ...looks[0], stage: stages[0] })}` : "";
  const inSky = weather === "clear" ? "" : `, ${tr(...SKIES[weather].name).toLowerCase()}`;
  const s = tr("с", "s");
  const send = challenge && best && (
    code ? (
      <Share
        key={code}
        big
        path={`/race?d=${code}${withLook}`}
        label={`${tr("Надіслати виклик", "Send challenge")}: ${best.total.toFixed(2)} ${s}${inSky}`}
        copied={tr("Скопійовано. Встав у чат другові", "Copied. Paste it into a chat with your friend")}
        onShared={() => rememberSent(code)}
      />
    ) : (
      <p role="status" className="text-sm text-red-400">{tr("Цей рекорд не записався для виклику. Проїдь ще раз.", "This run could not be saved as a challenge. Drive again.")}</p>
    )
  );
  const runCode = finish && score ? encodeDuel({ slug: a.slug, stage: stages[0], reaction: finish.reaction, shiftTicks: score.results[0].shiftTicks, launch: finish.runs[0].launch, weather }, score.results[0].quarterMile) : "";
  // Відповідь має сенс, лише коли виклик побито
  const answer = !duel || (score && score.totals[0] < score.totals[1]);

  const soundLabel = noAudio ? tr("Звук недоступний", "Sound unavailable") : sound
    ? <>{tr("Звук", "Sound")}<span className="phone:hidden">{tr(" заїзду", " on")}</span></>
    : <><span className="phone:hidden">{tr("Заїзд без звуку", "Sound off")}</span><span className="hidden phone:inline">{tr("Без звуку", "Muted")}</span></>;

  return (
    <>
      <div data-race className="space-y-5">
        <div className={`flex flex-wrap items-center gap-2 phone:gap-1.5 ${racing ? "phone:hidden" : ""}`}>
          <button aria-pressed={sound && !noAudio} disabled={noAudio} onClick={() => setSound(!sound)} className="chip">{soundLabel}</button>
          <button disabled={busy} onClick={() => setIntro(true)} aria-label={tr("Як грати", "How to play")} className="chip disabled:opacity-60"><span className="phone:hidden">{tr("Як грати", "How to play")}</span><span aria-hidden className="hidden font-bold phone:inline">?</span></button>
        </div>

        {!racing && (
          <>
            {challenge && <ChallengeBanner sky={sky.choice} onSky={sky.pick} onStart={launch} send={send} />}
            {duel && <DuelBanner duel={duel} own={own} rivalName={looks[1]?.name} weather={weather} onStart={launch} />}
            <Lineup grid={grid} locked={locked} challenge={challenge} duel={Boolean(duel)} colors={COLORS} onGarage={setGarage} />
            {best && manual && !challenge && <BestLine best={best} ideal={ideal} inSky={inSky} locked={locked} />}
            {/* Липне до низу: на невисокому екрані кнопку видно без гортання */}
            {!duel && !challenge && <div className="sticky bottom-4 z-10 flex justify-center pt-1 phone:hidden"><button onClick={launch} className="cta px-20 py-4 text-2xl">{tr("Старт", "Start")}</button></div>}
          </>
        )}

        {racing && (
          <Arena ref={arena} race={race} grid={grid} shown={shown} score={score} manual={manual} weather={weather} shiftPoints={shiftPoints} colors={COLORS}>
            {/* Інші налаштування на телефоні під час заїзду сховані */}
            {!noAudio && (
              <button onClick={() => setSound(!sound)} aria-label={sound ? tr("Вимкнути звук заїзду", "Mute the race") : tr("Увімкнути звук заїзду", "Unmute the race")} className="absolute left-0 top-0.5 hidden size-11 place-items-center rounded-full border border-line phone:grid">
                <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-2"><path d={`M4 9v6h4l5 4V5L8 9z${sound ? "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" : "M16.5 9.5l5 5M21.5 9.5l-5 5"}`} /></svg>
              </button>
            )}
            {phase === "running" && manual && <button onClick={() => race.quit("dnf")} className="chip absolute right-0 top-1">{tr("Здатися", "Give up")}</button>}
            <span className="display text-5xl tabular-nums">{(score ? score.totals[0] : shown.t).toFixed(2)}</span>
            <Status race={race} score={score} cars={[a, b]} weather={weather} manual={manual} head={head} duel={duel} own={own} />
            {busy && manual && (
              <button onPointerDown={race.press} className="cta w-full max-w-80 touch-manipulation select-none py-5 text-2xl aria-disabled:opacity-50 phone:hidden" aria-disabled={idlePedal}>
                {pedal}
              </button>
            )}
            {!busy && (
              <div className="flex flex-wrap items-center justify-center gap-3 phone:hidden">
                <button onClick={() => start()} className="cta px-10 py-3 text-xl">{tr("Ще раз", "Again")}</button>
                {locked ? <Link href="/race" className="chip">{tr("Вільний заїзд", "Free race")}</Link> : <button onClick={race.reset} className="chip">{tr("Змінити авто", "Change car")}</button>}
                {!fixedRide && <button onClick={() => { race.reset(); launch(); }} className="chip">{tr("Змінити режим або погоду", "Change mode or weather")}</button>}
              </div>
            )}
            {phase === "done" && manual && score && finish && (
              <>
                <p role="status" className="text-sm font-semibold tabular-nums">
                  {finish.before === null ? tr("Перший рекорд на цьому авто", "First record in this car")
                    : score.totals[0] < finish.before ? tr(`${score.won ? "Новий" : "Зате новий"} особистий рекорд! Було ${finish.before.toFixed(2)} с`, `${score.won ? "New" : "Still, a new"} personal best! It was ${finish.before.toFixed(2)} s`)
                    : `${tr("Твій рекорд", "Your best")}: ${finish.before.toFixed(2)} ${s}`}
                  {award?.medal && ` ${award.medal.icon}`}
                </p>
                {challenge ? send : answer ? (
                  <Share key={score.totals[0]} path={`/race?d=${runCode}${withLook}`} label={duel && !own ? tr("Відповісти на виклик", "Answer the challenge") : tr("Кинути виклик", "Challenge a friend")} onShared={() => rememberSent(runCode)} />
                ) : (
                  <p className="text-sm text-muted">{own ? tr(`Твій рекорд ${duel!.total.toFixed(2)} с ще тримається`, `Your ${duel!.total.toFixed(2)} s record still stands`) : tr(`Побий ${duel!.total.toFixed(2)} с, щоб відповісти на виклик`, `Beat ${duel!.total.toFixed(2)} s to answer the challenge`)}</p>
                )}
              </>
            )}
            {phase === "done" && <button onClick={race.openVideo} className="chip border-accent text-ink">🎬 {tr("Відео фінішу", "Finish video")}</button>}
            {!busy && extra}
            {!busy && <p className="hidden text-xs text-muted sm:block pointer-coarse:hidden">{tr("Пробіл: реванш", "Space: rematch")}</p>}
          </Arena>
        )}

        {phase === "done" && manual && score && finish && (
          <Summary total={score.totals[0]} result={score.results[0]} reaction={finish.reaction} ideal={ideal} launched={launched} perfect={finish.perfect} shifts={score.results[0].shiftTicks.length} medal={award?.medal} next={award?.next} />
        )}
        {phase === "done" && score && finish && <Results pair={pair} finish={finish} score={score} weather={weather} manual={manual} ideal={ideal} rivalDial={rivalDial} colors={COLORS} />}
      </div>

      {(!busy || manual) && (
        <div data-bar className="hidden phone:bottom-bar">
          {!racing && <button onClick={launch} className="cta h-full flex-1 text-2xl">{tr("Старт", "Start")}</button>}
          {busy && <button onPointerDown={race.press} className="cta h-full flex-1 touch-manipulation select-none text-2xl aria-disabled:opacity-50" aria-disabled={idlePedal}>{pedal}</button>}
          {racing && !busy && (
            <>
              <button onClick={() => start()} className="cta arm h-full flex-1 text-2xl">{tr("Ще раз", "Again")}</button>
              {locked ? <Link href="/race" className="chip arm grid place-items-center">{tr("Вільний заїзд", "Free race")}</Link> : <button onClick={race.reset} className="chip arm">{tr("Змінити авто", "Change car")}</button>}
            </>
          )}
        </div>
      )}

      {intro && (
        <Intro
          onClose={() => setIntro(false)}
          // У «Заїзді дня» тренування витратило б спробу
          onTrain={onResult ? undefined : () => {
            setIntro(false);
            void start(true);
          }}
        />
      )}

      {ask && (
        <StartDialog
          ride={bracket ? "bracket" : mode}
          onRide={(ride) => {
            setMode(ride === "auto" ? "auto" : "manual");
            setBracketOn(ride === "bracket");
          }}
          onStart={() => start()}
          onClose={() => setAsk(false)}
        >
          <RideOptions grid={grid} manual={manual} weather={<WeatherPicker value={sky.choice} onChange={sky.pick} reveal={bracket ? skyLabel(weather, tr) : undefined} />}>
            {bracket && <DialIn dial={dial} rivalDial={rivalDial} ideal={ideal} onDial={setNamed} />}
            {manual && !bracket && <DriverPicker driver={driver} onDriver={setDriver} />}
          </RideOptions>
        </StartDialog>
      )}

      {race.video && finish && score && (
        <FinishVideo
          volume={sound && !noAudio ? VOLUME : 0}
          cars={pair}
          stages={stages}
          looks={looks}
          colors={COLORS}
          runs={finish.runs}
          offsets={[finish.reaction, finish.rival]}
          headline={score.breakout ? tr("Зашвидко", "Too fast") : score.draw ? tr("Нічия", "Draw") : score.gap < PHOTO_FINISH ? tr("Фотофініш", "Photo finish") : score.won ? tr("Перемога", "Victory") : manual ? tr("Реванш буде", "Rematch time") : tr("Фініш", "Finish")}
          won={score.won}
          onClose={race.closeVideo}
        />
      )}

      {garage !== null && (
        <Garage
          cars={cars}
          heading={garage ? tr("Обери суперника", "Pick a rival") : tr("Обери своє авто", "Pick your car")}
          selected={pair[garage]}
          onPick={(car) => grid.take(garage, car)}
          onMine={garage ? undefined : grid.takeMine}
          onClose={() => setGarage(null)}
        />
      )}
    </>
  );
}
