import { simulate } from "@402/core";
import type { Metadata } from "next";
import { Day } from "@/components/day";
import { getCars } from "@/lib/api";
import { dayPair, dayWeather, kyivDate } from "@/lib/day";

export const metadata: Metadata = { title: "Заїзд дня", description: "Одна пара авто на день для всіх. Три спроби." };
export const dynamic = "force-dynamic";

export default async function DayPage() {
  const cars = await getCars();
  if (!cars?.length) return <p>Каталог недоступний. Перевір, чи запущений API і чи заповнена база.</p>;
  const date = kyivDate();
  const weather = dayWeather(date);
  const pair = dayPair(cars, date);
  return <Day key={date} date={date} weather={weather} pair={pair} ideal={pair.map((c) => simulate(c, { weather }).quarterMile)} />;
}
