import type { Weather } from "@402/core";
import { useEffect, useState } from "react";
import { loadSky, rollWeather, saveSky, type SkyChoice } from "@/lib/weather";

/** Погода: у дуелі й дні задана, у вільному заїзді її обирають. */
export function useSky(fixed: Weather | undefined, locked: boolean) {
  const [choice, setChoice] = useState<SkyChoice>(fixed ?? "clear");
  /** Погода останнього або наступного заїзду: для «Випадкової» вже те, що випало */
  const [weather, setWeather] = useState<Weather>(fixed ?? "clear");

  useEffect(() => {
    if (locked) return;
    const saved = loadSky();
    setChoice(saved);
    setWeather(saved === "random" ? rollWeather() : saved);
  }, [locked]);

  function pick(next: SkyChoice) {
    setChoice(next);
    setWeather(next === "random" ? rollWeather() : next);
    saveSky(next);
  }

  return { choice, weather, setWeather, pick, reroll: () => setWeather(choice === "random" ? rollWeather() : choice) };
}
