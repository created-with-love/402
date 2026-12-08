import { CONDITIONS, type Weather, WEATHERS } from "@402/core";
import type { Text, Tr } from "./i18n";

const degrees = (w: Weather) => `${CONDITIONS[w].celsius > 0 ? "+" : "−"}${Math.abs(CONDITIONS[w].celsius)}°`;

export const SKIES: Record<Weather, { icon: string; name: Text; note: Text }> = {
  clear: { icon: "🌙", name: ["Ясно", "Clear"], note: ["сухо, як у заводських замірах", "dry, just like the factory tests"] },
  cool: { icon: "🍃", name: ["Прохолодно", "Cool"], note: ["густе повітря додає сил мотору, але спортивна гума холодна", "dense air helps the engine, but sport tyres stay cold"] },
  heat: { icon: "🔥", name: ["Спека", "Heat"], note: ["мотору бракує повітря, асфальт плавиться", "the engine is short of air and the tarmac is melting"] },
  rain: { icon: "🌧️", name: ["Дощ", "Rain"], note: ["мокро й слизько, повний привід у виграші", "wet and slippery, all-wheel drive has the edge"] },
  snow: { icon: "❄️", name: ["Сніг", "Snow"], note: ["усі на зимовій гумі, вирішує привід. Газуй обережно", "everyone is on winter tyres and traction decides. Easy on the gas"] },
};

/** «🌧️ Дощ, +15°» */
export const skyLabel = (w: Weather, tr: Tr) => `${SKIES[w].icon} ${tr(...SKIES[w].name)}, ${degrees(w)}`;


export type SkyChoice = Weather | "random";
const KEY = "weather";

export const rollWeather = () => WEATHERS[Math.floor(Math.random() * WEATHERS.length)];

export function loadSky(): SkyChoice {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "random" ? saved : (WEATHERS.find((w) => w === saved) ?? "clear");
  } catch {
    return "clear";
  }
}

export function saveSky(choice: SkyChoice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // Сховище закрите: вибір живе, поки відкрита сторінка
  }
}
