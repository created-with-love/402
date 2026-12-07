import "server-only";
import type { CatalogCar } from "@402/core";
import { catalog, sortCars } from "@402/core/catalog";
import { records, type RecordEntry } from "@402/core/records";

/** Опублікований сайт працює без API: ті самі дані лежать у packages/core, і не треба чекати, поки прокинеться безкоштовний сервер. */
const API = process.env.API_URL ?? (process.env.NODE_ENV === "production" ? null : "http://localhost:4020");
const sorted = sortCars(catalog);

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export const getCars = async () => (API ? get<CatalogCar[]>("/cars") : sorted);

export const getRecords = async (metric: string, cls: string) =>
  API ? get<RecordEntry[]>(`/records?metric=${metric}&class=${cls}`) : records.filter((r) => r.metric === metric && r.class === cls);
