"use client";

import { useEffect, useRef } from "react";

export type Mode = "manual" | "auto";

const RULES = [
  ["Чекай на зелений", "Три жовті вогні, тоді зелений. Пауза щоразу інша. На третьому жовтому затисни газ і тримай."],
  ["Відпусти на зелений", <><span className="pointer-coarse:hidden">Пробіл, ↑ або велика кнопка.</span><span className="hidden pointer-coarse:inline">Велика кнопка внизу екрана.</span> Бігунок у зеленій зоні дає ідеальний старт. Відпустиш раніше, буде фальстарт. Можна й просто натиснути на зелений.</>],
  ["Перемикай", "Та сама кнопка. Тисни, коли вся стрічка ламп над приладами стане червоною."],
  ["Будь першим на 402 м", "Запізнишся з передачею, мотор упреться у відсічку."],
] as const;

/** Правила й вибір коробки; показується сам перед першим заїздом. */
export function Intro({ manualOnly, onChoose, onClose }: { manualOnly?: boolean; onChoose: (mode: Mode) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="intro-title" className="m-auto max-h-[94dvh] w-[min(94vw,40rem)] max-w-none rounded-2xl border border-line bg-bg p-4 text-ink sm:p-7 flat:w-[94vw] flat:p-4">
      <h2 id="intro-title" className="display text-3xl">Як заїхати</h2>
      <ol className="my-4 grid gap-3 sm:my-5 sm:gap-4 flat:my-2 flat:gap-y-2 sm:grid-cols-2">
        {RULES.map(([name, text], i) => (
          <li key={name} className="flex gap-3">
            <span className="display w-4 shrink-0 text-2xl leading-none text-accent">{i + 1}</span>
            <div>
              <h3 className="font-bold leading-tight">{name}</h3>
              <p className="mt-0.5 text-sm leading-snug text-muted sm:mt-1 sm:leading-normal flat:mt-0 flat:leading-snug">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      {manualOnly && <button onClick={() => onChoose("manual")} className="cta w-full py-3 text-xl">Зрозуміло, на старт</button>}
      {!manualOnly && <h3 className="mb-2 font-bold sm:mb-3 flat:mb-1">Яка коробка?</h3>}
      <div className={manualOnly ? "hidden" : "grid grid-cols-2 gap-3"}>
        {(
          [
            ["manual", "Механіка", "Старт і передачі на тобі"],
            ["auto", "Автомат", "Авто їде само, ти дивишся"],
          ] as const
        ).map(([mode, name, text]) => (
          <button key={mode} onClick={() => onChoose(mode)} className="flex flex-col rounded-xl border border-line bg-panel p-3 text-left sm:p-4 flat:px-4 flat:py-2 hover:border-accent">
            <span className="display block text-xl sm:text-2xl">{name}</span>
            <span className="text-xs text-muted sm:text-sm">{text}</span>
          </button>
        ))}
      </div>
      {/* Останньою в розмітці, щоб фокус одразу був на виборі коробки */}
      <button onClick={() => dialog.current?.close()} className="chip absolute right-4 top-4 sm:right-7 sm:top-7 flat:right-4 flat:top-3">Закрити</button>
    </dialog>
  );
}
