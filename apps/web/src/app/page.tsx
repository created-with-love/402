import type { CatalogCar } from "@402/core";
import Link from "next/link";
import { Hero } from "@/components/hero";
import { getCars } from "@/lib/api";
import { hp, title } from "@/lib/car";
import { dayPair, kyivDate } from "@/lib/day";
import { carPhoto } from "@/lib/photos";

export const dynamic = "force-dynamic";

const BATTLES = [
  ["Легенди дев'яностих", "toyota-supra-a80-supra-twin-turbo", "bmw-m3-e36-m3-3-2"],
  ["Ракета з багажником проти M5", "audi-a6-c8-rs6-avant-performance", "bmw-m5-f90-m5-cs"],
  ["Розетка проти бензину", "tesla-model-3-2019-model-3-performance", "bmw-m3-g80-m3-competition-xdrive"],
  ["Маленькі й злі", "mazda-mx-5-nd-mx-5-2-0", "mini-cooper-f56-john-cooper-works"],
  ["Токіо проти Штутгарта", "nissan-gt-r-r35-gt-r", "porsche-911-992-911-carrera-s"],
  ["Тихі V6", "volkswagen-passat-cc-b6-passat-cc-3-6-v6-4motion", "chrysler-200-uf-200-3-6-v6-awd"],
] as const;

export default async function Home() {
  const cars = await getCars();
  if (!cars?.length) return <p>Каталог недоступний. Перевір, чи запущений API і чи заповнена база.</p>;
  const find = (slug: string) => cars.find((c) => c.slug === slug);
  const battles = BATTLES.flatMap(([name, a, b]) => {
    const pair = [find(a), find(b)];
    return pair[0] && pair[1] ? [{ name, pair: pair as CatalogCar[] }] : [];
  });

  const today = dayPair(cars, kyivDate());

  return (
    <div className="space-y-14">
      <Hero pairs={battles.map((b) => b.pair)} count={cars.length} />

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-accent/60 bg-panel p-5 sm:p-7">
        <div>
          <h2 className="display text-3xl sm:text-4xl">Заїзд дня</h2>
          <p className="mt-2 text-lg">{today.map((c) => `${title(c)} ${c.generation}`).join(" проти ")}</p>
          <p className="text-muted">Вгадай швидшого й доведи за три спроби.</p>
        </div>
        <Link href="/day" className="cta px-10 py-3 text-xl">Спробувати</Link>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-panel p-5 sm:p-7">
        <div>
          <h2 className="display text-3xl sm:text-4xl">Вгадай свій час</h2>
          <p className="mt-2 text-lg">Lanos проти GT-R, і шанси рівні</p>
          <p className="text-muted">Назви свій час на 402 м. Повільніше авто стартує раніше.</p>
        </div>
        <Link href="/race?a=daewoo-lanos-t100-lanos-1-5&b=nissan-gt-r-r35-gt-r&t=1" className="cta px-10 py-3 text-xl">Отримати фору</Link>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-panel p-5 sm:p-7">
        <div>
          <h2 className="display text-3xl sm:text-4xl">Мій гараж</h2>
          <p className="mt-2 text-lg">Збери свою машину й дай їй ім&apos;я</p>
          <p className="text-muted">Фарба, диски, смуга, крило, посадка. На трасі вона буде саме такою.</p>
        </div>
        <Link href="/garage" className="cta px-10 py-3 text-xl">Збирати</Link>
      </section>

      <section>
        <h2 className="display mb-5 text-3xl sm:text-4xl">Хто кого?</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {battles.map(({ name, pair }) => (
            <li key={name}>
              {/* Кожна половина садить за кермо саме того авто, якого торкнулися */}
              <div className="h-full overflow-hidden rounded-2xl bg-panel">
                <div className="relative grid grid-cols-2 gap-1">
                  {pair.map((car, i) => {
                    const { src } = carPhoto(car);
                    return (
                      <Link key={car.slug} href={`/race?a=${car.slug}&b=${pair[1 - i].slug}`} className="group flex flex-col bg-raised">
                        <span className="relative block h-36 overflow-hidden sm:h-44">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {src && <img src={src} alt="" className="size-full object-cover transition duration-300 group-hover:scale-105" />}
                          <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: i ? "var(--car-b)" : "var(--car-a)" }} />
                        </span>
                        <span className="flex-1 px-3 py-2.5 text-sm leading-tight group-hover:text-accent"><span className="block text-xs text-muted">Їхати на</span><b>{title(car)}</b>, {hp(car)}&nbsp;к.с.</span>
                      </Link>
                    );
                  })}
                  <span aria-hidden className="display pointer-events-none absolute left-1/2 top-18 -translate-x-1/2 -translate-y-1/2 text-4xl drop-shadow-[0_2px_10px_#000] sm:top-22">VS</span>
                </div>
                <h3 className="display p-4 text-2xl">{name}</h3>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-5 border-t border-line pt-10">
        <div>
          <h2 className="display text-3xl sm:text-4xl">А як їдуть найшвидші?</h2>
          <p className="mt-2 text-muted">Реальні заміри серійних і тюнінгованих авто з усього світу.</p>
        </div>
        <Link href="/records" className="chip px-6 py-3 text-base">Рекорди світу</Link>
      </section>
    </div>
  );
}
