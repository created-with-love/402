import { WEATHERS } from "@402/core";
import { type SkyChoice, skyLabel, SKIES } from "@/lib/weather";
import { useTr } from "./i18n";

/** Погода перед стартом. Діє на обидва авто однаково. */
export function WeatherPicker({ value, onChange, reveal }: { value: SkyChoice; onChange: (choice: SkyChoice) => void; /** Що випало, якщо це треба знати наперед */ reveal?: string }) {
  const tr = useTr();
  return (
    <div className="space-y-2 text-center">
      <div role="group" aria-label={tr("Погода", "Weather")} className="flex flex-wrap items-center justify-center gap-2 phone:gap-1.5">
        {([...WEATHERS, "random"] as const).map((w) => (
          <button key={w} aria-pressed={value === w} onClick={() => onChange(w)} className="chip whitespace-nowrap">
            {w === "random" ? `🎲 ${tr("Випадкова", "Random")}` : `${SKIES[w].icon} ${tr(...SKIES[w].name)}`}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-balance text-sm text-muted">{value === "random" ? (reveal ? `${tr("Випало", "Rolled")}: ${reveal}` : tr("дізнаєшся на старті, щоразу інша", "revealed at the start, different every time")) : `${skyLabel(value, tr).split(", ")[1]}: ${tr(...SKIES[value].note)}`}</p>
    </div>
  );
}
