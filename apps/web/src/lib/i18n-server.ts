import "server-only";
import { cookies, headers } from "next/headers";
import { fromBrowser, type Lang, LANG_COOKIE, toLang, translator } from "./i18n";

export async function getLang(): Promise<Lang> {
  return toLang((await cookies()).get(LANG_COOKIE)?.value) ?? fromBrowser((await headers()).get("accept-language"));
}

export const getTr = async () => translator(await getLang());

/** Картку в чаті малює бот без мови браузера, тож її мову каже посилання: та, якою грає автор. */
export const cardLang = async (value: unknown) => toLang(value) ?? (await getLang());
