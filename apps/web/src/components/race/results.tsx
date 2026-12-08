import type { CatalogCar, Weather } from "@402/core";
import { fullTitle } from "@/lib/car";
import type { Finish, Score } from "@/lib/race-session";
import { skyLabel } from "@/lib/weather";
import { useTr } from "../i18n";
import { SpeedChart } from "../speed-chart";

interface Props {
  pair: CatalogCar[];
  finish: Finish;
  score: Score;
  weather: Weather;
  manual: boolean;
  ideal: number;
  rivalDial: number;
  colors: readonly string[];
}

/** Графік швидкості й таблиця під трасою. */
export function Results({ pair, finish, score: { results, totals }, weather, manual, ideal, rivalDial, colors }: Props) {
  const tr = useTr();
  const sec = (n: number | null) => (n === null ? tr("не досяг", "not reached") : `${n.toFixed(2)} ${tr("с", "s")}`);
  return (
    <section className="grid gap-6 rounded-2xl bg-panel p-4 sm:p-5 md:grid-cols-2">
      <SpeedChart cars={pair} shifts={results.map((r) => r.shiftTicks)} launches={finish.runs.map((r) => r.launch)} weather={weather} colors={colors} names={pair.map(fullTitle)} />
      <table className="w-full self-start text-sm">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-2 font-normal">{tr("Результат", "Result")}</th>
            {pair.map((c, i) => (
              <th key={i} className="py-2 pr-2 font-normal">{c.name}</th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums [&_td]:border-t [&_td]:border-line [&_td]:py-2 [&_td]:pr-2">
          <tr><td>{tr("Погода", "Weather")}</td><td colSpan={2}>{skyLabel(weather, tr)}</td></tr>
          <tr className="font-bold"><td>{tr("402 м", "402 m")}</td>{results.map((r, i) => <td key={i}>{sec(r.quarterMile)}</td>)}</tr>
          {manual && <tr><td>{tr("Реакція", "Reaction")}</td><td>{sec(finish.reaction)}</td><td>{sec(finish.rival - finish.head)}</td></tr>}
          {manual && <tr><td>{tr("Разом із реакцією", "Including reaction")}</td>{totals.map((t, i) => <td key={i}>{sec(i ? t - finish.head : t)}</td>)}</tr>}
          {finish.dial !== null && <tr><td>{tr("Названий час", "Called time")}</td><td>{sec(finish.dial)}</td><td>{sec(rivalDial)}</td></tr>}
          {manual && <tr><td>{tr("Комп'ютер, звичайний старт", "Computer, normal launch")}</td><td>{sec(ideal)}</td><td /></tr>}
          <tr><td>{tr("На фініші, км/год", "Trap speed, km/h")}</td>{results.map((r, i) => <td key={i}>{r.trapKmh.toFixed(0)}</td>)}</tr>
          <tr><td>{tr("0-100 у заїзді", "0-100 in this run")}</td>{results.map((r, i) => <td key={i}>{sec(r.zeroTo100)}</td>)}</tr>
          <tr><td>{tr("0-100 за паспортом", "0-100 factory")}</td>{pair.map((c, i) => <td key={i}>{c.factory.zeroTo100.toFixed(1)} {tr("с", "s")}</td>)}</tr>
        </tbody>
      </table>
    </section>
  );
}
