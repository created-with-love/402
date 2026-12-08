import type { Tr } from "./i18n";

/** Скільки днів поспіль зіграно «Заїзд дня», у цьому браузері. */
const KEY = "day-streak";

interface Streak {
  last: string;
  count: number;
}

const dayBefore = (date: string) => new Date(Date.parse(`${date}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

function read(): Streak | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Streak | null;
    return s && typeof s.last === "string" && Number.isInteger(s.count) && s.count > 0 ? s : null;
  } catch {
    return null;
  }
}

/** Жива серія: вчорашню ще можна продовжити сьогодні. */
export function currentStreak(date: string) {
  const s = read();
  return s && (s.last === date || s.last === dayBefore(date)) ? s.count : 0;
}

/** День зіграно повністю. Повторний виклик того самого дня нічого не змінює. */
export function finishDay(date: string) {
  const s = read();
  if (s?.last === date) return s.count;
  const count = s?.last === dayBefore(date) ? s.count + 1 : 1;
  try {
    localStorage.setItem(KEY, JSON.stringify({ last: date, count }));
  } catch {
    // Без сховища серія просто не збережеться
  }
  return count;
}

const plural = new Intl.PluralRules("uk");
export const days = (n: number, tr: Tr) => tr(`${n} ${{ one: "день", few: "дні" }[plural.select(n) as string] ?? "днів"}`, `${n} ${n === 1 ? "day" : "days"}`);
