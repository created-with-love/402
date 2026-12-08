"use client";

import { useEffect, useRef } from "react";

const RULES = [
  ["Чекай на третій жовтий", "Тоді затисни газ і тримай. Раніше не варто: мотор перекрутиться й колеса забуксують."],
  ["Відпусти на зелений", <><span className="pointer-coarse:hidden">Газ це пробіл, ↑ або велика кнопка.</span><span className="hidden pointer-coarse:inline">Газ це велика кнопка внизу екрана.</span> Бігунок у зеленій зоні дає ідеальний старт. Відпустиш до зеленого, буде фальстарт.</>],
  ["Перемикай на червоному", "Та сама кнопка, коли вся стрічка ламп стане червоною. Ідеальні передачі поспіль збирають комбо."],
  ["Будь першим на 402 м", "Проґавиш передачу, і мотор упреться у відсічку."],
] as const;

/** Правила на вимогу. Перший заїзд навчає сам, підказками на трасі. */
export function Intro({ onTrain, onClose }: { onTrain?: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="intro-title" className="m-auto max-h-[94dvh] w-[min(94vw,40rem)] max-w-none rounded-2xl border border-line bg-bg p-4 text-ink sm:p-7 flat:w-[94vw] flat:p-4">
      <h2 id="intro-title" className="display text-3xl">Як заїхати</h2>
      <ol className="my-5 grid gap-4 sm:grid-cols-2 flat:my-2 flat:gap-2">
        {RULES.map(([name, text], i) => (
          <li key={name} className="flex gap-3">
            <span className="display w-4 shrink-0 text-2xl leading-none text-accent">{i + 1}</span>
            <div>
              <h3 className="font-bold leading-tight">{name}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      {onTrain && <button onClick={onTrain} className="cta w-full py-3 text-xl">Заїзд із підказками</button>}
      <button onClick={() => dialog.current?.close()} className="chip absolute right-4 top-4 sm:right-7 sm:top-7 flat:right-4 flat:top-3">Закрити</button>
    </dialog>
  );
}
