"use client";

import { type ReactNode, useEffect, useRef } from "react";
import type { Text } from "@/lib/i18n";
import { useTr } from "./i18n";

export type Mode = "manual" | "auto";
export type Ride = Mode | "bracket";

const RIDES: readonly (readonly [Ride, Text, Text, string])[] = [
  ["manual", ["Механіка", "Manual"], ["Старт і передачі на тобі", "You launch and shift"], "M5 5v14M12 5v14M19 5v7H5"],
  ["auto", ["Автомат", "Automatic"], ["Авто їде само, порівнюєш машини", "Cars drive themselves, you compare"], "M12 3v18M8 7h8M8 12h8M8 17h8"],
  ["bracket", ["Вгадай свій час", "Call your time"], ["Назви час, слабше авто дістане фору", "Call your time, the slower car gets a head start"], "M12 8v5l3 2M9 2h6M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16"],
];

/** Питаємо перед кожним заїздом з гаража. Реванш їде так само, без запитань. */
export function StartDialog({ ride, onRide, onStart, onClose, children }: { ride: Ride; onRide: (ride: Ride) => void; onStart: () => void; onClose: () => void; children?: ReactNode }) {
  const tr = useTr();
  const dialog = useRef<HTMLDialogElement>(null);
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    go.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      aria-labelledby="ride-title"
      className="m-auto max-h-[94dvh] w-[min(94vw,46rem)] max-w-none rounded-2xl border border-line bg-bg p-0 text-ink"
    >
      <div className="p-4 sm:p-7 flat:p-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="ride-title" className="display text-3xl sm:text-4xl">{tr("Як їдемо?", "How do we race?")}</h2>
          <button onClick={() => dialog.current?.close()} className="chip">{tr("Закрити", "Close")}</button>
        </div>
        <div role="group" aria-label={tr("Режим заїзду", "Race mode")} className="my-5 grid gap-3 sm:grid-cols-3 flat:my-2 flat:grid-cols-3 phone:my-3 phone:gap-2">
          {RIDES.map(([id, name, about, icon]) => (
            <button
              key={id}
              aria-pressed={ride === id}
              onClick={() => onRide(id)}
              className="flex items-center gap-4 rounded-2xl border-2 border-line bg-panel p-4 text-left transition hover:border-muted aria-pressed:border-accent aria-pressed:bg-accent/15 sm:flex-col sm:items-start sm:gap-3 phone:p-3"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-10 shrink-0 fill-none stroke-accent stroke-2 sm:size-12 flat:hidden" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
              <span>
                <span className="display block text-2xl leading-tight">{tr(...name)}</span>
                <span className="mt-1 block text-sm text-muted">{tr(...about)}</span>
              </span>
            </button>
          ))}
        </div>
        {children}
        <button ref={go} onClick={onStart} className="cta sticky bottom-3 z-10 mt-5 w-full py-4 text-2xl phone:mt-3 phone:py-3">{tr("На старт", "To the line")}</button>
      </div>
    </dialog>
  );
}
