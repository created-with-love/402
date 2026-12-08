import type { CatalogCar, Weather } from "@402/core";
import type { Metadata } from "next";
import { skyLabel } from "./weather";
import { hp, title } from "./car";
import { encodeLook, kitName, type Look } from "./look";

const image = (query: string) => [{ url: `/og?${query}`, width: 1200, height: 630 }];

/** Теги для соцмереж: у чаті видно саму машину, ім'я й мотор. */
export function carCard(look: Look, car: CatalogCar): Metadata {
  const name = look.name ? `${look.name}: ${title(car)}` : title(car);
  const description = [`${hp(car)} к.с.`, look.stage && `Stage ${look.stage}`, look.kit && kitName(car.make, look.kit)].filter(Boolean).join(" · ") + " · Виклич на 402 метри!";
  return { title: name, description, openGraph: { title: name, description, siteName: "402м", locale: "uk_UA", type: "website", images: image(`car=${encodeLook(look)}`) } };
}

export function duelCard(code: string, total: number, weather: Weather, car: CatalogCar, look: Look | null): Metadata {
  const name = `${look?.name ? `${look.name} кидає виклик: побий` : "Побий"} ${total.toFixed(2)} с на ${title(car)} ${car.generation}`;
  const description = `${weather === "clear" ? "" : `${skyLabel(weather)}. `}Однакові авто. Вирішують старт і передачі.`;
  return { title: name, description, openGraph: { title: name, description, siteName: "402м", locale: "uk_UA", type: "website", images: image(`d=${encodeURIComponent(code)}${look ? `&car=${encodeLook(look)}` : ""}`) } };
}
