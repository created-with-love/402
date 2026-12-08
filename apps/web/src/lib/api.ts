import "server-only";
import type { CatalogCar } from "@402/core";
import { catalog, sortCars } from "@402/core/catalog";
import { englishCar, englishRecord } from "@402/core/english";
import { records, type RecordEntry } from "@402/core/records";
import type { Lang } from "./i18n";
import { getLang } from "./i18n-server";

/** Опублікований сайт працює без API: ті самі дані лежать у packages/core, і не треба чекати, поки прокинеться безкоштовний сервер. */
const API = process.env.API_URL ?? (process.env.NODE_ENV === "production" ? null : "http://localhost:4020");
const sorted = sortCars(catalog);
const sortedEnglish = sorted.map(englishCar);

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Мова за замовчуванням та, яку обрав гравець. */
export async function getCars(lang?: Lang) {
  const english = (lang ?? (await getLang())) === "en";
  if (!API) return english ? sortedEnglish : sorted;
  const cars = await get<CatalogCar[]>("/cars");
  return english ? (cars?.map(englishCar) ?? null) : cars;
}

export async function getRecords(metric: string, cls: string) {
  const found = API ? await get<RecordEntry[]>(`/records?metric=${metric}&class=${cls}`) : records.filter((r) => r.metric === metric && r.class === cls);
  return (await getLang()) === "en" ? (found?.map(englishRecord) ?? null) : found;
}
