"use client";

import { useTr } from "./i18n";

/** Авто або рекордів немає: під час розробки не запущений API. */
export function NoCatalog() {
  const tr = useTr();
  return <p>{tr("Каталог недоступний. Перевір, чи запущений API і чи заповнена база.", "The catalog is unavailable. Check that the API is running and the database is seeded.")}</p>;
}
