import type { Metadata } from "next";
import { NoCatalog } from "@/components/no-catalog";
import { Workshop } from "@/components/workshop";
import { getCars } from "@/lib/api";
import { translator } from "@/lib/i18n";
import { cardLang } from "@/lib/i18n-server";
import { decodeLook } from "@/lib/look";
import { peopleOpen } from "@/lib/people";
import { carCard } from "@/lib/share-card";

type Search = Promise<{ car?: string | string[]; lang?: string | string[] }>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const query = await searchParams;
  const lang = await cardLang(query.lang);
  const cars = (await getCars(lang)) ?? [];
  const look = decodeLook(query.car, cars);
  const car = look && cars.find((c) => c.slug === look.slug);
  return car ? carCard(look, car, lang) : { title: translator(lang)("Мій гараж", "My garage") };
}

export default async function GaragePage({ searchParams }: { searchParams: Search }) {
  const { car } = await searchParams;
  const cars = await getCars();
  if (!cars?.length) return <NoCatalog />;
  return <Workshop key={String(car)} cars={cars} shared={decodeLook(car, cars)} canPublish={peopleOpen} />;
}
