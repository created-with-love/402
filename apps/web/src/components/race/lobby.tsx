import { type Duel, encodeDuel, type Weather } from "@402/core";
import Link from "next/link";
import type { ReactNode } from "react";
import { medalFor } from "@/lib/best";
import { type SkyChoice, skyLabel } from "@/lib/weather";
import { CarCard } from "../car-card";
import { useTr } from "../i18n";
import { WeatherPicker } from "../weather-picker";
import type { Grid } from "./use-grid";

const banner = "rounded-2xl border border-accent/60 bg-panel p-4 text-center sm:p-6";

function StartButton({ onStart }: { onStart: () => void }) {
  const tr = useTr();
  return <button onClick={onStart} className="cta mt-4 px-16 py-4 text-2xl phone:hidden">{tr("Старт", "Start")}</button>;
}

export function ChallengeBanner({ sky, onSky, onStart, send }: { sky: SkyChoice; onSky: (sky: SkyChoice) => void; onStart: () => void; send: ReactNode }) {
  const tr = useTr();
  return (
    <div className={banner}>
      <h1 className="display text-3xl sm:text-5xl">{tr("Виклик другу", "Challenge a friend")}</h1>
      <p className="mx-auto mt-2 max-w-xl text-balance text-muted">
        {tr(
          "Обери авто й проїдь 402 м якнайкраще. Друг отримає посилання й поїде на такому самому авто проти запису твого найкращого заїзду.",
          "Pick a car and drive your best 402 m. Your friend gets a link and races the same car against a replay of your best run.",
        )}
      </p>
      <div className="mt-4"><WeatherPicker value={sky} onChange={onSky} /></div>
      <StartButton onStart={onStart} />
      {send && <div className="mt-4">{send}</div>}
    </div>
  );
}

export function DuelBanner({ duel, own, rivalName, weather, onStart }: { duel: Duel; own: boolean; rivalName?: string; weather: Weather; onStart: () => void }) {
  const tr = useTr();
  const [total, reaction, quarter] = [duel.total, duel.reaction, duel.result.quarterMile].map((n) => `${n.toFixed(2)} ${tr("с", "s")}`);
  return (
    <div className={banner}>
      <h1 className="display text-3xl sm:text-5xl">
        {own ? tr("Твій привид:", "Your ghost:") : rivalName ? tr(`${rivalName} кидає виклик: побий`, `${rivalName} challenges you: beat`) : tr("Виклик: побий", "Challenge: beat")} {total}
      </h1>
      {own && <p className="mt-2 font-semibold">{tr("Поруч їде запис твого заїзду. Обжени себе, а посилання можна надіслати другові.", "You are racing a replay of your own run. Beat yourself, or send the link to a friend.")}</p>}
      <p className="mt-2 text-balance text-muted">
        {tr(
          `Авто однакові, тож вирішують старт і передачі. У записі: реакція ${reaction}, 402 м за ${quarter}. Погода: ${skyLabel(weather, tr)}.`,
          `Both cars are the same, so the launch and the shifts decide. In the replay: ${reaction} reaction, 402 m in ${quarter}. Weather: ${skyLabel(weather, tr)}.`,
        )}
      </p>
      <StartButton onStart={onStart} />
    </div>
  );
}

interface LineupProps {
  grid: Grid;
  locked: boolean;
  challenge: boolean;
  duel: boolean;
  colors: readonly string[];
  onGarage: (side: 0 | 1) => void;
}

/** Картки авто перед стартом. */
export function Lineup({ grid, locked, challenge, duel, colors, onGarage }: LineupProps) {
  const tr = useTr();
  return (
    <div className={`relative grid gap-4 ${challenge ? "mx-auto max-w-xl" : "md:grid-cols-2 flat:grid-cols-2"}`}>
      {(challenge ? [grid.a] : grid.stock).map((car, i) => (
        <CarCard
          key={i}
          locked={locked}
          car={car}
          stage={grid.stages[i]}
          onStage={(s) => grid.choose(i as 0 | 1, car, s)}
          onSwap={i && !locked ? grid.swap : undefined}
          label={i ? (duel ? tr("Запис суперника", "Rival's replay") : tr("Суперник", "Rival")) : tr("Ти за кермом", "You drive")}
          color={colors[i]}
          onChange={() => onGarage(i as 0 | 1)}
        />
      ))}
      {!challenge && <span aria-hidden className="display pointer-events-none absolute left-1/2 top-[38%] hidden -translate-x-1/2 text-6xl drop-shadow-[0_4px_16px_#000] md:block">VS</span>}
    </div>
  );
}

/** Особистий рекорд на обраному авто. */
export function BestLine({ best, ideal, inSky, locked }: { best: Duel; ideal: number; inSky: string; locked: boolean }) {
  const tr = useTr();
  const { medal, next } = medalFor(best.total - ideal);
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-sm tabular-nums">
      <span>
        {tr("Твій рекорд", "Your best")}{inSky}: <b>{best.total.toFixed(2)}&nbsp;{tr("с", "s")}</b> {medal?.icon}
        {next && <span className="text-muted"> {tr(`до ${next.goal[0]} ${next.gap.toFixed(2)} с`, `${next.gap.toFixed(2)} s to ${next.goal[1]}`)}</span>}
      </span>
      {!locked && <Link href={`/race?d=${encodeDuel(best, best.result.quarterMile)}`} className="chip">{tr("Проти свого привида", "Race your ghost")}</Link>}
    </p>
  );
}
