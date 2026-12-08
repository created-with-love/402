import { QUARTER_MILE, type Weather } from "@402/core";
import type { ReactNode, Ref } from "react";
import { title } from "@/lib/car";
import { revZone } from "@/lib/launch";
import { type Frame, LIGHTS, PHOTO_FINISH, type Phase, type Score } from "@/lib/race-session";
import { Gauge, RevBar, ShiftLights } from "../gauge";
import { useTr } from "../i18n";
import { Track } from "../track";
import { cueFor } from "./cues";
import type { Grid } from "./use-grid";
import type { RaceState } from "./use-race";

interface Props {
  ref: Ref<HTMLElement>;
  race: RaceState;
  grid: Grid;
  shown: Frame;
  score: Score | null;
  manual: boolean;
  weather: Weather;
  shiftPoints: number[];
  colors: readonly string[];
  /** Годинник, педаль і кнопки між приладами */
  children: ReactNode;
}

/** Траса з підказками, прилади обох авто й пульт між ними. */
export function Arena({ ref, race, grid: { a, pair, stages, looks }, shown, score, manual, weather, shiftPoints, colors, children }: Props) {
  const tr = useTr();
  const { phase, busy, lights, hit, coaching, drive } = race;
  const cue = manual && busy ? cueFor({ shown, lights, car: pair[0], shiftPoints, coaching: coaching && !score }) : null;
  const me = shown.cars[0];
  return (
    <section ref={ref} className="overflow-hidden rounded-2xl bg-panel">
      <div className="relative">
        <Track cars={pair} state={shown.cars} stages={stages} looks={looks} weather={weather} perfect={hit?.n ?? 0} colors={colors} confetti={Boolean(score && (score.won || !manual))} />
        {cue && (
          <p aria-live="polite" className={`display pointer-events-none absolute inset-x-0 top-16 mx-auto w-fit max-w-[92%] text-balance rounded-xl px-5 py-2 text-center text-2xl leading-tight sm:text-4xl flat:top-2 flat:text-xl ${cue.hot ? "cue-hot bg-accent text-[#140500]" : "bg-black/75 text-white"}`}>
            {tr(...cue.text)}
            {cue.keys && <span className="mt-0.5 block font-sans text-sm font-semibold not-italic pointer-coarse:hidden">{tr("пробіл, ↑ або велика кнопка", "space, ↑ or the big button")}</span>}
          </p>
        )}
        {hit && phase === "running" && (
          <p key={hit.n} aria-hidden className={`display perfect pointer-events-none absolute inset-x-0 text-center uppercase leading-none ${coaching ? "top-[52%]" : "top-[30%]"}`}>
            <span className="perfect-text inline-block text-4xl sm:text-6xl flat:text-3xl">{hit.kind === "launch" ? tr("Ідеальний старт!", "Perfect launch!") : tr("Ідеально!", "Perfect!")}</span>
            {hit.combo > 1 && <span className="block text-3xl text-white drop-shadow-[0_2px_8px_#000] sm:text-5xl flat:text-2xl">{tr("комбо", "combo")} ×{hit.combo}</span>}
          </p>
        )}
        {phase === "done" && score && <Verdict score={score} manual={manual} />}
        <TrafficLight phase={phase} lights={lights} faded={shown.t > 2.5} />
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60">
          {[1, 0].map((i) => (
            <span key={i} className="absolute inset-y-0 left-0" style={{ width: `${Math.min(1, shown.cars[i].x / QUARTER_MILE) * 100}%`, background: colors[i], height: i ? "100%" : "50%" }} />
          ))}
          {shown.ghost !== undefined && <span title={tr("Твій рекорд", "Your best")} className="absolute -top-1 bottom-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${Math.min(1, shown.ghost / QUARTER_MILE) * 100}%` }} />}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5 phone:space-y-2 phone:py-3 flat:py-2">
        {manual && busy && me.x === 0 ? <RevBar held={shown.held ?? 0} zone={revZone(a, weather)} /> : manual && <ShiftLights rpm={me.rpm} shiftAt={shiftPoints[me.gear - 1] ?? Infinity} moving={phase === "running" && me.kmh > 0} />}
        <div className="grid grid-cols-2 items-center gap-4 md:grid-cols-[1fr_1.3fr_1fr] phone:gap-y-2 flat:grid-cols-[1fr_1.3fr_1fr]">
          {pair.map((car, i) => (
            <div key={i} className={`min-w-0 text-center ${i ? "md:order-3 flat:order-3" : ""}`}>
              <Gauge {...shown.cars[i]} redline={car.engine.redline} gears={car.gearbox.ratios.length} color={colors[i]} />
              <p className="truncate text-sm font-semibold flat:hidden">{title(car)}</p>
              {/* Порожнє місце зліва тримає прилади на одній висоті */}
              {drive && (
                <p data-driver={i || undefined} className="min-h-10 text-balance text-sm leading-5 text-muted flat:hidden">
                  {i === 1 && (phase === "done" && score && !score.draw
                    ? <>{tr(...drive.driver.name)}: <i>{tr("«", "“")}{tr(...(score.won ? drive.driver.lost : drive.driver.won))}{tr("»", "”")}</i></>
                    : `${tr("За кермом", "Driver:")} ${tr(...drive.driver.name)}`)}
                </p>
              )}
            </div>
          ))}
          <div className="relative order-first col-span-2 flex flex-col items-center gap-2 sm:min-h-48 text-center md:order-2 md:col-span-1 phone:min-h-0 phone:gap-1.5 flat:order-2 flat:col-span-1">{children}</div>
        </div>
      </div>
    </section>
  );
}

function Verdict({ score: { gap, won, draw, breakout }, manual }: { score: Score; manual: boolean }) {
  const tr = useTr();
  const close = gap < PHOTO_FINISH;
  return (
    <>
      {close && <span aria-hidden className="photo-flash pointer-events-none absolute inset-0 bg-white" />}
      <p aria-hidden className="display verdict-in pointer-events-none absolute right-4 top-14 text-right text-4xl uppercase leading-none drop-shadow-[0_3px_12px_#000] sm:right-6 sm:text-6xl flat:top-3 flat:text-4xl">
        {close && <span className="mb-1 block text-xl text-white sm:text-3xl">{tr("Фотофініш!", "Photo finish!")}</span>}
        {breakout ? tr("Зашвидко", "Too fast") : draw ? tr("Нічия", "Draw") : won ? tr("Перемога", "Victory") : manual ? tr("Поразка", "Defeat") : tr("Другий", "Second")}
        <span className="mt-1 block text-xl text-accent sm:text-3xl">{gap.toFixed(2)} {tr("с", "s")}</span>
      </p>
    </>
  );
}

function TrafficLight({ phase, lights, faded }: { phase: Phase; lights: number; faded: boolean }) {
  const tr = useTr();
  return (
    <div
      className={`absolute left-1/2 top-4 flex -translate-x-1/2 flat:left-auto flat:right-3 flat:top-2 flat:translate-x-0 transition-opacity duration-500 ${faded ? "opacity-0" : ""} gap-2 rounded-full bg-black/70 px-4 py-2.5`}
      role="img"
      aria-label={lights > LIGHTS ? tr("Зелений", "Green") : tr(`Світлофор: ${lights} з ${LIGHTS}`, `Start lights: ${lights} of ${LIGHTS}`)}
    >
      {Array.from({ length: LIGHTS + 1 }, (_, i) => {
        const on = i === LIGHTS ? lights > LIGHTS : lights > i && lights <= LIGHTS;
        const color = phase === "foul" ? "#ef4444" : on ? (i === LIGHTS ? "#22c55e" : "#facc15") : "#272b38";
        return <span key={i} className="size-5 rounded-full" style={{ background: color, boxShadow: on || phase === "foul" ? `0 0 18px ${color}` : "none" }} />;
      })}
    </div>
  );
}
