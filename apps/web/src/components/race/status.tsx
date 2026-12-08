import type { CatalogCar, Duel, Weather } from "@402/core";
import { fullTitle } from "@/lib/car";
import type { Text, Tr } from "@/lib/i18n";
import { type Finish, NOTES, type Score } from "@/lib/race-session";
import { skyLabel } from "@/lib/weather";
import { useTr } from "../i18n";
import type { RaceState } from "./use-race";

interface Props {
  race: RaceState;
  score: Score | null;
  cars: readonly [CatalogCar, CatalogCar];
  weather: Weather;
  manual: boolean;
  /** Фора гравця, с */
  head: number;
  duel?: Duel;
  own: boolean;
}

function outcome({ totals, results, gap, won, draw, breakout }: Score, finish: Finish, { cars, manual, duel, own }: Props, tr: Tr) {
  if (breakout) return tr(`Зашвидко! Названо ${finish.dial!.toFixed(2)}, проїхано ${results[0].quarterMile.toFixed(2)} с`, `Too fast! You said ${finish.dial!.toFixed(2)} and ran ${results[0].quarterMile.toFixed(2)} s`);
  if (draw) return tr("Нічия!", "It's a draw!");
  if (duel) {
    const what = own ? (won ? tr("Себе обігнано", "You beat yourself") : tr("Привид швидший", "Your ghost was faster")) : won ? tr("Виклик побито", "Challenge beaten") : tr("Запис швидший", "The replay was faster");
    return `${what}: ${totals[0].toFixed(2)} ${tr("проти", "vs")} ${totals[1].toFixed(2)} ${tr("с", "s")}`;
  }
  const what = won ? tr("Перемога", "Winner") : manual ? tr("Поразка", "Defeat. Winner") : tr("Перемога суперника", "Rival wins");
  return `${what}: ${fullTitle(cars[won ? 0 : 1])}, ${tr("відрив", "by")} ${gap.toFixed(2)} ${tr("с", "s")}`;
}

/** Рядок під годинником: підказка, оцінка передачі або підсумок. */
export function Status(props: Props) {
  const tr = useTr();
  const { race: { phase, busy, lights, note, finish }, score, weather, head } = props;
  return (
    <span aria-live="polite" className="min-h-12 text-balance font-semibold phone:min-h-6">
      {phase === "foul" && tr("Фальстарт! Дочекайся зеленого.", "Jump start! Wait for green.")}
      {phase === "dnf" && tr("Не доїхали. Наступного разу пощастить!", "Did not finish. Better luck next time!")}
      {phase === "lights" && lights === 0 && head < 0 && tr("Суперник повільніший і рушає першим. Чекай на свій світлофор", "Your rival is slower and goes first. Wait for your own lights")}
      {busy && (note ? tr(...(NOTES[note] as Text)) : phase === "lights" && (lights > 0 || head >= 0) && skyLabel(weather, tr))}
      {phase === "done" && score && finish && outcome(score, finish, props, tr)}
    </span>
  );
}
