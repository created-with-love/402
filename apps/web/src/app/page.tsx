import type { CatalogCar } from "@402/core";
import Link from "next/link";
import { Hero } from "@/components/hero";
import { NoCatalog } from "@/components/no-catalog";
import { getCars } from "@/lib/api";
import { chassis, hp, title } from "@/lib/car";
import { dayPair, kyivDate } from "@/lib/day";
import type { Text } from "@/lib/i18n";
import { getTr } from "@/lib/i18n-server";
import { carPhoto } from "@/lib/photos";

export const dynamic = "force-dynamic";

const BATTLES: readonly (readonly [name: Text, a: string, b: string])[] = [
  [["Легенди дев'яностих", "Nineties legends"], "toyota-supra-a80-supra-twin-turbo", "bmw-m3-e36-m3-3-2"],
  [["Ракета з багажником проти M5", "Rocket with a boot vs M5"], "audi-a6-c8-rs6-avant-performance", "bmw-m5-f90-m5-cs"],
  [["Розетка проти бензину", "Plug vs petrol"], "tesla-model-3-2019-model-3-performance", "bmw-m3-g80-m3-competition-xdrive"],
  [["Маленькі й злі", "Small and angry"], "mazda-mx-5-nd-mx-5-2-0", "mini-cooper-f56-john-cooper-works"],
  [["Токіо проти Штутгарта", "Tokyo vs Stuttgart"], "nissan-gt-r-r35-gt-r", "porsche-911-992-911-carrera-s"],
  [["Тихі V6", "Quiet V6s"], "volkswagen-passat-cc-b6-passat-cc-3-6-v6-4motion", "chrysler-200-uf-200-3-6-v6-awd"],
];

export default async function Home() {
  const tr = await getTr();
  const cars = await getCars();
  if (!cars?.length) return <NoCatalog />;
  const find = (slug: string) => cars.find((c) => c.slug === slug);
  const battles = BATTLES.flatMap(([name, a, b]) => {
    const pair = [find(a), find(b)];
    return pair[0] && pair[1] ? [{ name: tr(...name), pair: pair as CatalogCar[] }] : [];
  });

  const today = dayPair(cars, kyivDate());

  return (
    <div className="space-y-14">
      <Hero pairs={battles.map((b) => b.pair)} count={cars.length} />

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-accent/60 bg-panel p-5 sm:p-7">
        <div>
          <h2 className="display text-3xl sm:text-4xl">{tr("Заїзд дня", "Race of the day")}</h2>
          <p className="mt-2 text-lg">{today.map((c) => `${title(c)} ${chassis(c)}`).join(tr(" проти ", " vs "))}</p>
          <p className="text-muted">{tr("Вгадай швидшого й доведи за три спроби.", "Guess the faster car and prove it in three attempts.")}</p>
        </div>
        <Link href="/day" className="cta px-10 py-3 text-xl">{tr("Спробувати", "Try it")}</Link>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-panel p-5 sm:p-7">
        <div>
          <h2 className="display text-3xl sm:text-4xl">{tr("Вгадай свій час", "Call your time")}</h2>
          <p className="mt-2 text-lg">{tr("Lanos проти GT-R, і шанси рівні", "Lanos vs GT-R, and the odds are even")}</p>
          <p className="text-muted">{tr("Назви свій час на 402 м. Повільніше авто стартує раніше.", "Call your 402 m time. The slower car starts first.")}</p>
        </div>
        <Link href="/race?a=daewoo-lanos-t100-lanos-1-5&b=nissan-gt-r-r35-gt-r&t=1" className="cta px-10 py-3 text-xl">{tr("Отримати фору", "Get a head start")}</Link>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-panel p-5 sm:p-7">
        <div>
          <h2 className="display text-3xl sm:text-4xl">{tr("Мій гараж", "My garage")}</h2>
          <p className="mt-2 text-lg">{tr("Збери свою машину й дай їй ім'я", "Build your car and give it a name")}</p>
          <p className="text-muted">{tr("Фарба, диски, смуга, крило, посадка. На трасі вона буде саме такою.", "Paint, rims, stripe, wing, ride height. It looks exactly like that on the track.")}</p>
        </div>
        <Link href="/garage" className="cta px-10 py-3 text-xl">{tr("Збирати", "Build")}</Link>
      </section>

      <section>
        <h2 className="display mb-5 text-3xl sm:text-4xl">{tr("Хто кого?", "Who wins?")}</h2>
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
                        <span className="flex-1 px-3 py-2.5 text-sm leading-tight group-hover:text-accent"><span className="block text-xs text-muted">{tr("Їхати на", "Drive the")}</span><b>{title(car)}</b>, {hp(car)}&nbsp;{tr("к.с.", "hp")}</span>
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
          <h2 className="display text-3xl sm:text-4xl">{tr("А як їдуть найшвидші?", "How fast are the fastest?")}</h2>
          <p className="mt-2 text-muted">{tr("Реальні заміри серійних і тюнінгованих авто з усього світу.", "Real-world times of stock and tuned cars from around the globe.")}</p>
        </div>
        <Link href="/records" className="chip px-6 py-3 text-base">{tr("Рекорди світу", "World records")}</Link>
      </section>
    </div>
  );
}
