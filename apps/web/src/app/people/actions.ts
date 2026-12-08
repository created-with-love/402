"use server";

import { revalidatePath } from "next/cache";
import { getCars } from "@/lib/api";
import { getTr } from "@/lib/i18n-server";
import { decodeLook, encodeLook } from "@/lib/look";
import { db, peopleOpen } from "@/lib/people";

/** Більше неперевірених не приймаємо: захист від засмічення */
const QUEUE = 200;
const STORY_MAX = 140;

export type Published = { ok: true; token: string } | { ok: false; error: string };

/** Дані приходять з мережі, тож тут перевіряється все. */
export async function publishCar(code: unknown, story: unknown, owner: unknown): Promise<Published> {
  const tr = await getTr();
  const look = decodeLook(code, (await getCars()) ?? []);
  if (!peopleOpen || !look) return { ok: false, error: tr("Ця машина не відкрилася. Збережи її ще раз.", "This car would not open. Save it again.") };
  if (look.name.trim().length < 2) return { ok: false, error: tr("Дай машині ім'я, хоча б дві літери.", "Give the car a name of at least two letters.") };
  if (typeof story !== "string" || story.length > STORY_MAX) return { ok: false, error: tr(`Історія має бути до ${STORY_MAX} символів.`, `Keep the story under ${STORY_MAX} characters.`) };
  const text = story.replace(/[\p{C}\s]+/gu, " ").trim();
  if (/https?:|www\.|@|\.(com|ua|net|org|ru|me)\b|\d{7,}/i.test(text)) return { ok: false, error: tr("Без посилань, телефонів і пошти, будь ласка.", "No links, phone numbers or emails, please.") };
  try {
    const rows = await db()<{ token: string }[]>`
      insert into "PlayerCar" (code, story, owner)
      select ${encodeLook(look)}, ${text}, ${owner === true}
      where (select count(*) from "PlayerCar" where not approved) < ${QUEUE}
      on conflict (code) do nothing
      returning token::text`;
    return rows[0] ? { ok: true, token: rows[0].token } : { ok: false, error: tr("Така машина вже є, або черга повна. Зміни ім'я чи спробуй пізніше.", "This car already exists, or the queue is full. Change the name or try later.") };
  } catch {
    return { ok: false, error: tr("Сервер не відповів. Спробуй ще раз.", "The server did not respond. Try again.") };
  }
}

/** Прибрати може лише той браузер, який публікував: ключ є тільки в нього. */
export async function removeCar(token: unknown) {
  if (!peopleOpen || typeof token !== "string" || !/^[0-9a-f-]{36}$/.test(token)) return false;
  try {
    await db()`delete from "PlayerCar" where token = ${token}::uuid`;
    revalidatePath("/people");
    return true;
  } catch {
    return false;
  }
}
