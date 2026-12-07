import { type CatalogCar, decodeDuel, encodeDuel, type Ghost } from "@402/core";

/** Надіслані з цього браузера виклики: щоб власне посилання не виглядало чужим. */
const KEY = "sent";
const KEEP = 30;

function sent(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((c) => typeof c === "string") : [];
  } catch {
    return [];
  }
}

export const isMine = (code: string) => sent().includes(code);

export function rememberSent(code: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([code, ...sent().filter((c) => c !== code)].slice(0, KEEP)));
  } catch {
    // Без сховища виклик усе одно працює
  }
}

/** Код виклику або null, якщо друг не зміг би його відкрити: перевіряємо тим самим кодом, що й у нього. */
export function challengeCode(ghost: Ghost, quarterMile: number, car: CatalogCar) {
  const code = encodeDuel(ghost, quarterMile);
  return decodeDuel(code, [car]) ? code : null;
}
