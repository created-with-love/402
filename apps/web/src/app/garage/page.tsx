import type { Metadata } from "next";
import { Workshop } from "@/components/workshop";
import { getCars } from "@/lib/api";
import { title } from "@/lib/car";
import { decodeLook } from "@/lib/look";
import { peopleOpen } from "@/lib/people";

type Search = Promise<{ car?: string | string[] }>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const cars = (await getCars()) ?? [];
  const look = decodeLook((await searchParams).car, cars);
  const car = look && cars.find((c) => c.slug === look.slug);
  return car ? { title: `${look.name || "Машина друга"}: ${title(car)}`, description: "Подивись на машину й виклич її на 402 метри." } : { title: "Мій гараж" };
}

export default async function GaragePage({ searchParams }: { searchParams: Search }) {
  const { car } = await searchParams;
  const cars = await getCars();
  if (!cars?.length) return <p>Каталог недоступний. Перевір, чи запущений API і чи заповнена база.</p>;
  return <Workshop key={String(car)} cars={cars} shared={decodeLook(car, cars)} canPublish={peopleOpen} />;
}
