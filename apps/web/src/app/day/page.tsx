import { simulate } from "@402/core";
import type { Metadata } from "next";
import { Day } from "@/components/day";
import { NoCatalog } from "@/components/no-catalog";
import { getCars } from "@/lib/api";
import { dayPair, dayWeather, kyivDate } from "@/lib/day";
import { getTr } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return { title: tr("Заїзд дня", "Race of the day"), description: tr("Одна пара авто на день для всіх. Три спроби.", "One pair of cars a day for everyone. Three attempts.") };
}
export const dynamic = "force-dynamic";

export default async function DayPage() {
  const cars = await getCars();
  if (!cars?.length) return <NoCatalog />;
  const date = kyivDate();
  const weather = dayWeather(date);
  const pair = dayPair(cars, date);
  return <Day key={date} date={date} weather={weather} pair={pair} ideal={pair.map((c) => simulate(c, { weather }).quarterMile)} />;
}
