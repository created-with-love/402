import { type CatalogCar, simulate, type Stage, tunable, tune } from "@402/core";
import { useMemo } from "react";
import { hp, title } from "@/lib/car";
import { carPhoto } from "@/lib/photos";

const DRIVE = { RWD: "задній", FWD: "передній", AWD: "повний" } as const;
const STAGES = [
  ["Сток", "Заводський стан"],
  ["Stage 1", "Прошивка мотора й коробки"],
  ["Stage 2", "Даунпайп, інтеркулер, прошивка, чіпкіші шини"],
] as const;

interface Props {
  /** Заводське авто; тюнінг рахується тут, щоб показати «до → після» */
  car: CatalogCar;
  stage: Stage;
  label: string;
  color: string;
  /** Дуель і заїзд дня: авто й тюнінг задані */
  locked?: boolean;
  onChange: () => void;
  /** Лише для суперника: помінятися авто */
  onSwap?: () => void;
  onStage: (stage: Stage) => void;
}

export function CarCard({ car, stage, label, color, locked, onChange, onSwap, onStage }: Props) {
  const { src, credit } = carPhoto(car);
  const canTune = tunable(car);
  const tuned = useMemo(() => tune(car, stage), [car, stage]);
  // Паспортні 0-100 мінус те, що модель виграла тюнінгом
  const sprint = useMemo(
    () => (tuned === car ? car.factory.zeroTo100 : car.factory.zeroTo100 + (simulate(tuned).zeroTo100 ?? 0) - (simulate(car).zeroTo100 ?? 0)),
    [car, tuned],
  );
  const changed = tuned !== car;
  const stats = [
    ["Потужність, к.с.", hp(car), hp(tuned), hp(tuned) / 750],
    ["Момент, Нм", car.engine.torqueNm, tuned.engine.torqueNm, tuned.engine.torqueNm / 1000],
    ["0-100, с", car.factory.zeroTo100.toFixed(1), sprint.toFixed(1), 3 / sprint],
  ] as const;

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl bg-panel" style={{ borderTop: `3px solid ${color}` }}>
      <div className="relative aspect-[16/10] bg-raised phone:aspect-[2/1]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt={`${car.make} ${car.model} ${car.generation}`} className="size-full object-cover" />}
        <div className="absolute inset-0 bg-linear-to-t from-panel via-transparent to-black/50" />
        <p className="absolute left-3 top-3 rounded-full px-3 py-1.5 text-sm font-bold text-black" style={{ background: color }}>{label}</p>
        {!locked && <button onClick={onChange} aria-label={`${label}: змінити авто`} className="absolute right-3 top-3 rounded-full bg-black/60 px-4 py-2 phone:py-3 text-sm font-semibold backdrop-blur hover:bg-accent hover:text-black">
          Змінити
        </button>}
        {credit && (
          <a href={credit.page} target="_blank" rel="noreferrer" className="absolute bottom-1 right-3 max-w-[45%] truncate text-[10px] text-white/60 hover:text-white">
            Фото: {credit.author || "Commons"}, {credit.license}
          </a>
        )}
      </div>
      <div className="px-4 pb-5 sm:px-5 phone:pb-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="display text-3xl leading-tight sm:text-4xl">{title(car)}</h2>
          {onSwap && <button onClick={onSwap} className="chip shrink-0 border-accent text-ink">Сісти за кермо</button>}
        </div>
        <p className="mt-1 text-sm text-muted">
          {car.generation} · {car.engine.name} · {car.massKg} кг · {DRIVE[car.drivetrain]} привід
        </p>
        {locked && <p className="mt-4 font-semibold">{STAGES[canTune ? stage : 0][0]}</p>}
        {!locked && <div role="group" aria-label={`${label}: тюнінг`} className="mt-4 phone:mt-3 grid grid-cols-3 gap-1 rounded-xl bg-bg p-1">
          {STAGES.map(([name], i) => (
            <button
              key={name}
              disabled={!canTune && i > 0}
              aria-pressed={(canTune ? stage : 0) === i}
              onClick={() => onStage(i as Stage)}
              className="rounded-lg py-2 phone:py-2.5 text-sm font-semibold text-muted transition hover:text-ink disabled:opacity-40 aria-pressed:bg-ink aria-pressed:text-bg"
            >
              {name}
            </button>
          ))}
        </div>}
        <p className="mt-2 min-h-8 text-xs text-muted">{canTune ? STAGES[stage][1] + (stage ? ". Прирости наближені." : "") : "Електромотор чіпом не прискорити."}</p>
        <dl className="mt-2 grid grid-cols-3 gap-4 max-[359px]:gap-2">
          {stats.map(([name, before, after, share]) => (
            <div key={name}>
              <dt className="text-xs text-muted max-[359px]:text-[10px]">{name}</dt>
              <dd className="whitespace-nowrap font-bold tabular-nums">
                {changed && before !== after && <span className="text-xs font-normal text-muted">{before} → </span>}
                {after}
              </dd>
              <div className="mt-1.5 h-1 rounded-full bg-raised">
                <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, share * 100)}%`, background: color }} />
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
