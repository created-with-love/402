import type { CatalogCar, Weather } from "@402/core";
import type { Metadata } from "next";
import { chassis, hp, title } from "./car";
import { type Lang, translator } from "./i18n";
import { encodeLook, kitName, type Look } from "./look";
import { skyLabel } from "./weather";

export const site = (lang: Lang) => ({
  siteName: lang === "uk" ? "402м" : "402m",
  locale: lang === "uk" ? "uk_UA" : "en_US",
  type: "website" as const,
  images: [{ url: `/share-${lang}.jpg`, width: 1200, height: 630, alt: translator(lang)("402м: дрегрейсинг на реальній фізиці", "402m: drag racing on real physics") }],
});

const card = (lang: Lang, title: string, description: string, query: string): Metadata => ({
  title,
  description,
  openGraph: { title, description, ...site(lang), images: [{ url: `/og?${query}&lang=${lang}`, width: 1200, height: 630 }] },
});

/** Теги для соцмереж: у чаті видно саму машину, ім'я й мотор. */
export function carCard(look: Look, car: CatalogCar, lang: Lang): Metadata {
  const tr = translator(lang);
  const name = look.name ? `${look.name}: ${title(car)}` : title(car);
  const facts = [`${hp(car)} ${tr("к.с.", "hp")}`, look.stage && `Stage ${look.stage}`, look.kit && tr(...kitName(car.make, look.kit)), tr("Виклич на 402 метри!", "Race it over 402 metres!")];
  return card(lang, name, facts.filter(Boolean).join(" · "), `car=${encodeLook(look)}`);
}

export function duelCard(code: string, total: number, weather: Weather, car: CatalogCar, look: Look | null, lang: Lang): Metadata {
  const tr = translator(lang);
  const time = total.toFixed(2);
  const ride = `${title(car)} ${chassis(car)}`;
  const name = tr(
    `${look?.name ? `${look.name} кидає виклик: побий` : "Побий"} ${time} с на ${ride}`,
    `${look?.name ? `${look.name} challenges you: beat` : "Beat"} ${time} s in a ${ride}`,
  );
  const sky = weather === "clear" ? "" : `${skyLabel(weather, tr)}. `;
  return card(lang, name, sky + tr("Однакові авто. Вирішують старт і передачі.", "Same car. The launch and the shifts decide."), `d=${encodeURIComponent(code)}${look ? `&car=${encodeLook(look)}` : ""}`);
}
