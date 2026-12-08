import type { RunResult } from "@402/core";
import type { Medal } from "@/lib/best";
import type { Text } from "@/lib/i18n";
import { useTr } from "./i18n";

interface Props {
  /** Реакція разом із 402 м */
  total: number;
  result: RunResult;
  reaction: number;
  /** Розрахунок: ідеальні передачі, звичайний старт, нульова реакція */
  ideal: number;
  /** Той самий розрахунок зі стартом гравця */
  launched: number;
  perfect: number;
  shifts: number;
  medal?: Medal;
  next?: { goal: Text; gap: number };
}

const signed = (n: number) => `${n > 0.004 ? "+" : n < -0.004 ? "−" : ""}${Math.abs(n).toFixed(2)}`;

/** З чого склався час гравця: так видно, що тренувати. */
export function Summary({ total, result, reaction, ideal, launched, perfect, shifts, medal, next }: Props) {
  const tr = useTr();
  const start = launched - ideal;
  const gears = result.quarterMile - launched;
  const parts = [
    [tr("Реакція на зелений", "Reaction to green"), reaction, "#facc15", reaction < 0.25 ? tr("Блискавично", "Lightning fast") : reaction < 0.4 ? tr("Добре", "Good") : tr("Можна швидше", "Could be quicker")],
    [tr("Старт з місця", "Launch"), start, "#38bdf8", start < -0.004 ? tr("Оберти влучні, час виграно", "Right revs, time gained") : start < 0.05 ? tr("Без втрат. Влучні оберти дадуть бонус", "Nothing lost. The right revs give a bonus") : tr("Оберти не в зеленій зоні", "Revs outside the green zone")],
    [tr("Передачі", "Shifts"), gears, "#ff5a1f", shifts ? tr(`Ідеальних ${perfect} з ${shifts}`, `${perfect} of ${shifts} perfect`) : tr("В електромобіля їх немає", "An electric car has none")],
  ] as const;
  const worst = parts.reduce((a, b) => (b[1] > a[1] ? b : a));
  const scale = Math.max(0.5, ...parts.map(([, v]) => Math.abs(v)));

  return (
    <section aria-label={tr("Розбір заїзду", "Run breakdown")} className="rounded-2xl bg-panel p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-18 place-items-center rounded-full bg-raised text-5xl">{medal?.icon ?? "🏁"}</span>
          <div>
            <p className="display text-3xl leading-none">{medal ? tr(...medal.name) : tr("Ще без медалі", "No medal yet")}</p>
            <p className="mt-1 text-sm text-muted">{next ? tr(`До ${next.goal[0]} лишилося ${next.gap.toFixed(2)} с`, `${next.gap.toFixed(2)} s to ${next.goal[1]}`) : tr("Найвища медаль на цьому авто", "Top medal for this car")}</p>
          </div>
        </div>
        <dl className="ml-auto flex flex-wrap gap-x-8 gap-y-3 phone:ml-0">
          {[[tr("402 м", "402 m"), result.quarterMile.toFixed(2), tr("с", "s")], [tr("На фініші", "Trap speed"), result.trapKmh.toFixed(0), tr("км/год", "km/h")], ["0-100", result.zeroTo100?.toFixed(2) ?? "–", tr("с", "s")]].map(([name, value, unit]) => (
            <div key={name}>
              <dt className="text-xs text-muted">{name}</dt>
              <dd className="display whitespace-nowrap text-3xl tabular-nums">{value} <span className="text-base text-muted">{unit}</span></dd>
            </div>
          ))}
        </dl>
      </div>
      <h3 className="mt-6 font-bold">{tr("Де твій час", "Where your time went")}</h3>
      <p className="text-sm text-muted">{tr(`Комп'ютер зі звичайним стартом їде ${ideal.toFixed(2)}\u00a0с. У тебе разом із реакцією ${total.toFixed(2)}\u00a0с.`, `The computer with a normal launch runs ${ideal.toFixed(2)}\u00a0s. You took ${total.toFixed(2)}\u00a0s including reaction.`)}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {parts.map(([name, value, color, text]) => (
          <li key={name} className={`rounded-xl bg-raised p-3 ${name === worst[0] && worst[1] > 0.1 ? "ring-1 ring-accent" : ""}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">{name}</span>
              <span className={`display whitespace-nowrap text-2xl tabular-nums ${value < -0.004 ? "text-green-400" : ""}`}>{signed(value)} {tr("с", "s")}</span>
            </div>
            <div className="my-2 h-2 rounded-full bg-bg">
              <div className="h-full rounded-full" style={{ width: `${Math.max(3, (Math.abs(value) / scale) * 100)}%`, background: value < -0.004 ? "#4ade80" : color }} />
            </div>
            <p className="text-xs text-muted">{text}{name === worst[0] && worst[1] > 0.1 && tr(". Тут найбільший запас", ". Most to gain here")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
