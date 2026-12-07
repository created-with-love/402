import { decodeDuel } from "@402/core";
import type { Metadata } from "next";
import Link from "next/link";
import { Race } from "@/components/race";
import { getCars } from "@/lib/api";

export const metadata: Metadata = { title: "Заїзд" };

type Search = Promise<{ d?: string | string[]; a?: string | string[]; b?: string | string[] }>;

export default async function RacePage({ searchParams }: { searchParams: Search }) {
  const { a, b, d } = await searchParams;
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
  return <Race key={`${a}-${b}`} cars={cars} mine={String(a)} rival={String(b)} />;
}
