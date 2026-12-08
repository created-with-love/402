import { CONDITIONS, type Weather, WEATHERS } from "@402/core";

const degrees = (w: Weather) => `${CONDITIONS[w].celsius > 0 ? "+" : "−"}${Math.abs(CONDITIONS[w].celsius)}°`;

export const SKIES: Record<Weather, { icon: string; name: string; note: string }> = {
  clear: { icon: "🌙", name: "Ясно", note: "сухо, як у заводських замірах" },
  cool: { icon: "🍃", name: "Прохолодно", note: "густе повітря додає сил мотору, але спортивна гума холодна" },
  heat: { icon: "🔥", name: "Спека", note: "мотору бракує повітря, асфальт плавиться" },
  rain: { icon: "🌧️", name: "Дощ", note: "мокро й слизько, повний привід у виграші" },
  snow: { icon: "❄️", name: "Сніг", note: "усі на зимовій гумі, вирішує привід. Газуй обережно" },
};

/** «🌧️ Дощ, +15°» */
export const skyLabel = (w: Weather) => `${SKIES[w].icon} ${SKIES[w].name}, ${degrees(w)}`;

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
