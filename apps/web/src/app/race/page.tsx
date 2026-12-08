import { decodeDuel } from "@402/core";
import type { Metadata } from "next";
import Link from "next/link";
import { NoCatalog } from "@/components/no-catalog";
import { Race } from "@/components/race/race";
import { getCars } from "@/lib/api";
import { translator } from "@/lib/i18n";
import { cardLang, getTr } from "@/lib/i18n-server";
import { decodeLook } from "@/lib/look";
import { duelCard } from "@/lib/share-card";

type Search = Promise<{ my?: string | string[]; vs?: string | string[]; l?: string | string[]; d?: string | string[]; a?: string | string[]; b?: string | string[]; t?: string | string[]; c?: string | string[]; lang?: string | string[] }>;

/** У месенджері виклик видно одразу: час і авто. */
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { d, l, lang: asked } = await searchParams;
  const lang = await cardLang(asked);
  const cars = (await getCars(lang)) ?? [];
  const duel = d === undefined ? null : decodeDuel(String(d), cars);
  const car = duel && cars.find((c) => c.slug === duel.slug);
  if (!duel || !car) return { title: translator(lang)("Заїзд", "Race") };
  return duelCard(String(d), duel.total, duel.weather ?? "clear", car, decodeLook(l, cars), lang);
}

export default async function RacePage({ searchParams }: { searchParams: Search }) {
  const { a, b, c, d, t, my, vs, l } = await searchParams;
  const cars = await getCars();
  if (!cars?.length) return <NoCatalog />;
  if (d !== undefined) {
    const duel = decodeDuel(String(d), cars);
    if (duel) return <Race key={String(d)} cars={cars} mine={duel.slug} rival={duel.slug} duel={duel} looks={[null, decodeLook(l, cars)]} locked />;
    const tr = await getTr();
    return (
      <div className="space-y-5 py-10 text-center">
        <h1 className="display text-4xl">{tr("Виклик не відкрився", "This challenge won't open")}</h1>
        <p className="text-muted">{tr("Посилання пошкоджене або застаріло: відтоді змінилися дані авто. Попроси друга надіслати нове або кинь виклик самостійно.", "The link is broken or out of date: the car data has changed since. Ask your friend for a new one or send your own challenge.")}</p>
        <Link href="/race?c=1" className="cta inline-block px-10 py-3 text-xl">{tr("Кинути свій виклик", "Send your own challenge")}</Link>
      </div>
    );
  }
  const looks = [decodeLook(my, cars), decodeLook(vs, cars)] as const;
  return <Race key={`${a}-${b}-${t}-${c}-${my}-${vs}`} cars={cars} looks={looks} mine={looks[0]?.slug ?? String(a)} rival={looks[1]?.slug ?? String(b)} bracket={t !== undefined} challenge={c !== undefined} />;
}
