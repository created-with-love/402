"use client";

import { useEffect, useRef } from "react";
import { useTr } from "./i18n";

/** Правила на вимогу. Перший заїзд навчає сам, підказками на трасі. */
export function Intro({ onTrain, onClose }: { onTrain?: () => void; onClose: () => void }) {
  const tr = useTr();
  const rules = [
    [tr("Чекай на третій жовтий", "Wait for the third yellow"), tr("Тоді затисни газ і тримай. Раніше не варто: мотор перекрутиться й колеса забуксують.", "Then press the gas and hold. Not earlier: the engine over-revs and the wheels spin.")],
    [tr("Відпусти на зелений", "Release on green"), <>
      <span className="pointer-coarse:hidden">{tr("Газ це пробіл, ↑ або велика кнопка.", "The gas is space, ↑ or the big button.")}</span><span className="hidden pointer-coarse:inline">{tr("Газ це велика кнопка внизу екрана.", "The gas is the big button at the bottom.")}</span>{" "}
      {tr("Бігунок у зеленій зоні дає ідеальний старт. Відпустиш до зеленого, буде фальстарт.", "With the marker in the green zone you get a perfect launch. Release before green and it's a jump start.")}
    </>],
    [tr("Перемикай на червоному", "Shift on red"), tr("Та сама кнопка, коли вся стрічка ламп стане червоною. Ідеальні передачі поспіль збирають комбо.", "Same button, when the whole light strip turns red. Perfect shifts in a row build a combo.")],
    [tr("Будь першим на 402 м", "Be first at 402 m"), tr("Проґавиш передачу, і мотор упреться у відсічку.", "Miss a shift and the engine hits the limiter.")],
  ] as const;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="intro-title" className="m-auto max-h-[94dvh] w-[min(94vw,40rem)] max-w-none rounded-2xl border border-line bg-bg p-4 text-ink sm:p-7 flat:w-[94vw] flat:p-4">
      <h2 id="intro-title" className="display text-3xl">{tr("Як заїхати", "How to race")}</h2>
      <ol className="my-5 grid gap-4 sm:grid-cols-2 flat:my-2 flat:gap-2">
        {rules.map(([name, text], i) => (
          <li key={i} className="flex gap-3">
            <span className="display w-4 shrink-0 text-2xl leading-none text-accent">{i + 1}</span>
            <div>
              <h3 className="font-bold leading-tight">{name}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      {onTrain && <button onClick={onTrain} className="cta w-full py-3 text-xl">{tr("Заїзд із підказками", "Guided race")}</button>}
      <button onClick={() => dialog.current?.close()} className="chip absolute right-4 top-4 sm:right-7 sm:top-7 flat:right-4 flat:top-3">{tr("Закрити", "Close")}</button>
    </dialog>
  );
}
