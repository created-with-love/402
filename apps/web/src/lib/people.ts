import "server-only";
import type { CatalogCar } from "@402/core";
import postgres from "postgres";
import { decodeLook, type Look } from "./look";

/** Авто гравців живуть у Postgres. Без PEOPLE_DATABASE_URL сайт працює як раніше, а сторінка й публікація сховані. */
const url = process.env.PEOPLE_DATABASE_URL;
export const peopleOpen = Boolean(url);

const store = globalThis as unknown as { people?: postgres.Sql };
export const db = () => (store.people ??= postgres(url!, { max: 2, idle_timeout: 20, prepare: false, onnotice: () => {} }));

export interface Person {
  id: string;
  look: Look;
  story: string;
  owner: boolean;
}

/** Лише перевірені вручну. */
export async function getPeople(cars: CatalogCar[]): Promise<Person[]> {
  const rows = await db()<{ id: string; code: string; story: string; owner: boolean }[]>`
    select id::text, code, story, owner from "PlayerCar" where approved order by "createdAt" desc limit 120`;
  return rows.flatMap(({ id, code, story, owner }) => {
    const look = decodeLook(code, cars);
    return look ? [{ id, look, story, owner }] : [];
  });
}
