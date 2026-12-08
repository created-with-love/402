import type { ReactNode } from "react";
import { fullTitle } from "@/lib/car";
import { DRIVERS } from "@/lib/rivals";
import { useTr } from "../i18n";
import type { Grid } from "./use-grid";

/** Вміст вікна «Як їдемо?»: хто на чому, погода й налаштування обраного режиму. */
export function RideOptions({ grid, manual, weather, children }: { grid: Grid; manual: boolean; weather: ReactNode; children: ReactNode }) {
  const tr = useTr();
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-panel px-4 py-3 phone:mb-3 phone:py-2">
        <p className="min-w-0 leading-tight">
          <span className="block text-lg font-bold">{manual ? tr("Ти за кермом", "You drive") : tr("Твоє авто", "Your car")}: {fullTitle(grid.a)}</span>
          <span className="block text-sm text-muted">{tr("Суперник", "Rival")}: {fullTitle(grid.b)}</span>
        </p>
        <button onClick={grid.swap} className="chip shrink-0">{tr("Поміняти", "Swap")}</button>
      </div>
      <div className="mb-4 phone:mb-3">{weather}</div>
      {children}
    </>
  );
}

/** «Вгадай свій час»: названий час і хто кому дає фору. */
export function DialIn({ dial, rivalDial, ideal, onDial }: { dial: number; rivalDial: number; ideal: number; onDial: (dial: number) => void }) {
  const tr = useTr();
  const head = dial - rivalDial;
  const by = Math.abs(head).toFixed(2);
  const lead = Math.abs(head) < 0.005 ? tr("стартуєте разом", "you start together") : head > 0 ? tr(`у тебе фора ${by} с`, `you get a ${by} s head start`) : tr(`у нього фора ${by} с`, `they get a ${by} s head start`);
  const step = (by: number) => onDial(Math.round((dial + by) * 100) / 100);
  return (
    <div className="space-y-2 rounded-2xl bg-panel p-4 text-center phone:p-3">
      <div className="flex items-center justify-center gap-4">
        <button aria-label={tr("Менше на 0.05 с", "0.05 s less")} disabled={dial < ideal - 0.2} onClick={() => step(-0.05)} className="chip size-11 text-xl disabled:opacity-40">−</button>
        <output className="display text-4xl tabular-nums">{dial.toFixed(2)}&nbsp;{tr("с", "s")}</output>
        <button aria-label={tr("Більше на 0.05 с", "0.05 s more")} disabled={dial > ideal + 3} onClick={() => step(0.05)} className="chip size-11 text-xl disabled:opacity-40">+</button>
      </div>
      <p className="text-balance text-sm text-muted">
        {tr(
          `За скільки проїдеш 402 м без реакції? Суперник назвав ${rivalDial.toFixed(2)} с, тож ${lead}. Їдь якнайближче до названого часу, але не швидше: за це поразка.`,
          `How fast will you cover 402 m, not counting reaction? Your rival said ${rivalDial.toFixed(2)} s, so ${lead}. Get as close to your time as you can, but not under it: that loses the race.`,
        )}
      </p>
    </div>
  );
}

/** Хто за кермом суперника; null це щоразу інший. */
export function DriverPicker({ driver, onDriver }: { driver: string | null; onDriver: (id: string | null) => void }) {
  const tr = useTr();
  const about = DRIVERS.find((d) => d.id === driver)?.about;
  return (
    <div className="space-y-2 text-center">
      <div role="group" aria-label={tr("Хто за кермом суперника", "Who drives the rival car")} className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-sm text-muted phone:w-full">{tr("За кермом суперника:", "Rival driver:")}</span>
        {[null, ...DRIVERS].map((d) => (
          <button key={d?.id ?? "any"} aria-pressed={driver === (d?.id ?? null)} onClick={() => onDriver(d?.id ?? null)} className="chip">{d ? tr(...d.name) : tr("Хтось", "Anyone")}</button>
        ))}
      </div>
      <p className="text-sm text-muted">{about ? tr(...about) : tr("щоразу інший водій", "a different driver every time")}</p>
    </div>
  );
}
