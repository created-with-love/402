import type { RunResult } from "@402/core";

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
  medal?: { icon: string; name: string };
  next?: { goal: string; gap: number };
}

const signed = (n: number) => `${n > 0.004 ? "+" : n < -0.004 ? "−" : ""}${Math.abs(n).toFixed(2)}`;

/** З чого склався час гравця: так видно, що тренувати. */
export function Summary({ total, result, reaction, ideal, launched, perfect, shifts, medal, next }: Props) {
  const start = launched - ideal;
  const gears = result.quarterMile - launched;
  const parts = [
    ["Реакція на зелений", reaction, "#facc15", reaction < 0.25 ? "Блискавично" : reaction < 0.4 ? "Добре" : "Можна швидше"],
    ["Старт з місця", start, "#38bdf8", start < -0.004 ? "Оберти влучні, час виграно" : start < 0.05 ? "Без втрат. Влучні оберти дадуть бонус" : "Оберти не в зеленій зоні"],
    ["Передачі", gears, "#ff5a1f", shifts ? `Ідеальних ${perfect} з ${shifts}` : "В електромобіля їх немає"],
  ] as const;
  const worst = parts.reduce((a, b) => (b[1] > a[1] ? b : a));
  const scale = Math.max(0.5, ...parts.map(([, v]) => Math.abs(v)));

  return (
    <section aria-label="Розбір заїзду" className="rounded-2xl bg-panel p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-18 place-items-center rounded-full bg-raised text-5xl">{medal?.icon ?? "🏁"}</span>
          <div>
            <p className="display text-3xl leading-none">{medal?.name ?? "Ще без медалі"}</p>
            <p className="mt-1 text-sm text-muted">{next ? `До ${next.goal} лишилося ${next.gap.toFixed(2)} с` : "Найвища медаль на цьому авто"}</p>
          </div>
        </div>
        <dl className="ml-auto flex flex-wrap gap-x-8 gap-y-3 phone:ml-0">
          {[["402 м", result.quarterMile.toFixed(2), "с"], ["На фініші", result.trapKmh.toFixed(0), "км/год"], ["0-100", result.zeroTo100?.toFixed(2) ?? "–", "с"]].map(([name, value, unit]) => (
            <div key={name}>
              <dt className="text-xs text-muted">{name}</dt>
              <dd className="display whitespace-nowrap text-3xl tabular-nums">{value} <span className="text-base text-muted">{unit}</span></dd>
            </div>
          ))}
        </dl>
      </div>
      <h3 className="mt-6 font-bold">Де твій час</h3>
      <p className="text-sm text-muted">Комп&apos;ютер зі звичайним стартом їде {ideal.toFixed(2)}&nbsp;с. У тебе разом із реакцією {total.toFixed(2)}&nbsp;с.</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {parts.map(([name, value, color, text]) => (
          <li key={name} className={`rounded-xl bg-raised p-3 ${name === worst[0] && worst[1] > 0.1 ? "ring-1 ring-accent" : ""}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">{name}</span>
              <span className={`display whitespace-nowrap text-2xl tabular-nums ${value < -0.004 ? "text-green-400" : ""}`}>{signed(value)} с</span>
            </div>
            <div className="my-2 h-2 rounded-full bg-bg">
              <div className="h-full rounded-full" style={{ width: `${Math.max(3, (Math.abs(value) / scale) * 100)}%`, background: value < -0.004 ? "#4ade80" : color }} />
            </div>
            <p className="text-xs text-muted">{text}{name === worst[0] && worst[1] > 0.1 && ". Тут найбільший запас"}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
