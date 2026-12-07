import { decodeDuel } from "@402/core";
import type { Metadata } from "next";
import Link from "next/link";
import { Race } from "@/components/race";
import { getCars } from "@/lib/api";
import { title } from "@/lib/car";

type Search = Promise<{ d?: string | string[]; a?: string | string[]; b?: string | string[]; t?: string | string[] }>;

/** У месенджері виклик видно одразу: час і авто. */
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { d } = await searchParams;
  const duel = d === undefined ? null : decodeDuel(String(d), (await getCars()) ?? []);
  const car = duel && (await getCars())?.find((c) => c.slug === duel.slug);
  if (!duel || !car) return { title: "Заїзд" };
  return { title: `Побий ${duel.total.toFixed(2)} с на ${title(car)} ${car.generation}`, description: "Однакові авто. Вирішують старт і передачі." };
}

export default async function RacePage({ searchParams }: { searchParams: Search }) {
  const { a, b, d, t } = await searchParams;
  const cars = await getCars();
  if (!cars?.length) return <p>Каталог недоступний. Перевір, чи запущений API і чи заповнена база.</p>;
  if (d !== undefined) {
    const duel = decodeDuel(String(d), cars);
    if (duel) return <Race key={String(d)} cars={cars} mine={duel.slug} rival={duel.slug} duel={duel} locked />;
    return (
      <div className="space-y-5 py-10 text-center">
        <h1 className="display text-4xl">Виклик не відкрився</h1>
        <p className="text-muted">Посилання пошкоджене або застаріло: відтоді змінилися дані авто.</p>
        <Link href="/race" className="cta inline-block px-10 py-3 text-xl">Вільний заїзд</Link>
      </div>
    );
  }
  return <Race key={`${a}-${b}-${t}`} cars={cars} mine={String(a)} rival={String(b)} bracket={t !== undefined} />;
}
