import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CarPreview } from "@/components/car-preview";
import { getCars } from "@/lib/api";
import { chassis, hp, title } from "@/lib/car";
import { getTr } from "@/lib/i18n-server";
import { lookParam } from "@/lib/look";
import { getPeople, peopleOpen } from "@/lib/people";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return { title: tr("Авто гравців", "Players' cars"), description: tr("Машини, які зібрали гравці 402. Обери будь-яку й виклич на чверть милі.", "Cars built by 402 players. Pick any and race it over a quarter mile.") };
}
export const dynamic = "force-dynamic";

export default async function People() {
  if (!peopleOpen) notFound();
  const tr = await getTr();
  const cars = (await getCars()) ?? [];
  const people = await getPeople(cars).catch(() => null);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="display text-4xl sm:text-6xl">{tr("Авто гравців", "Players' cars")}</h1>
          <p className="mt-2 max-w-xl text-muted">{tr("Машини, які зібрали інші. Позначка «Їжджу на такій» означає, що людина має таке авто насправді.", "Cars built by others. The “I drive one” badge means the person owns one in real life.")}</p>
        </div>
        <Link href="/garage" className="cta px-8 py-3 text-xl">{tr("Додати свою", "Add yours")}</Link>
      </div>
      {!people && <p role="status">{tr("Гараж зараз не відповідає. Спробуй трохи пізніше.", "The garage is not responding. Try again a bit later.")}</p>}
      {people?.length === 0 && <p className="rounded-2xl bg-panel p-8 text-center text-lg">{tr("Тут ще порожньо. Твоя машина може бути першою.", "Nothing here yet. Your car could be the first.")}</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {people?.map(({ id, look, story, owner }) => {
          const car = cars.find((c) => c.slug === look.slug)!;
          return (
            <li key={id} className="flex flex-col overflow-hidden rounded-2xl bg-panel">
              <CarPreview car={car} look={look} className="h-44" />
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="display text-2xl leading-tight">{look.name}</h2>
                  {owner && <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-black">{tr("Їжджу на такій", "I drive one")}</span>}
                </div>
                <p className="mt-1 text-sm text-muted">{title(car)} {chassis(car)}, {hp(car)}&nbsp;{tr("к.с.", "hp")}{look.stage ? ` · Stage ${look.stage}` : ""}</p>
                {story && <p className="mt-3 break-words">{story}</p>}
                <Link href={`/race?vs=${lookParam(look)}`} className="chip mt-4 self-start border-accent text-ink">{tr("Викликати на 402 м", "Race it over 402 m")}</Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
