import { type CatalogCar, type Duel, type Stage, tune } from "@402/core";
import { useEffect, useMemo, useState } from "react";
import { loadSide, type Side, saveSide } from "@/lib/choice";
import { type Look, loadMine } from "@/lib/look";

/** Моє авто й суперник, поки нічого не обрано */
const DEFAULTS = ["bmw-3-series-f30-340i", "bmw-m3-e46-m3"] as const;

interface Options {
  cars: CatalogCar[];
  mine: string;
  rival: string;
  locked: boolean;
  challenge: boolean;
  duel?: Duel;
  looks?: readonly [Look | null, Look | null];
  /** Минулий вибір із cookie для сторін, яких немає в посиланні */
  saved?: readonly [Side | null, Side | null];
}

/** Хто на чому їде: авто, тюнінг і власний вигляд обох. */
export function useGrid({ cars, mine, rival, locked, challenge, duel, looks: given, saved: remembered }: Options) {
  const pick = (...slugs: string[]) => slugs.map((s) => cars.find((c) => c.slug === s)).find(Boolean) ?? cars[0];
  const [a, setA] = useState(() => pick(mine, remembered?.[0]?.slug ?? "", DEFAULTS[0]));
  // Обрано M3, а типовий суперник теж M3: хай їде 340i
  const [other, setB] = useState(() => pick(rival, remembered?.[1]?.slug ?? "", remembered?.[0]?.slug === DEFAULTS[1] ? DEFAULTS[0] : DEFAULTS[1]));
  const b = challenge ? a : other;

  const [tuning, setStages] = useState<readonly [Stage, Stage]>(duel ? [duel.stage, duel.stage] : [given?.[0]?.stage ?? remembered?.[0]?.stage ?? 0, given?.[1]?.stage ?? remembered?.[1]?.stage ?? 0]);
  // Збережена машина впізнається за авто, навіть якщо обрана зі звичайного списку
  const [saved, setSaved] = useState<Look | null>(null);
  useEffect(() => setSaved(loadMine(cars)), [cars]);
  const stages = useMemo(() => (challenge ? ([tuning[0], tuning[0]] as const) : tuning), [challenge, tuning]);
  const myLook = [given?.[0], saved].find((l) => l?.slug === a.slug) ?? null;
  const rivalLook = given?.[1]?.slug === b.slug ? given[1] : null;
  const looks = useMemo(() => [myLook, rivalLook] as const, [myLook, rivalLook]);
  const stock = useMemo(() => [a, b], [a, b]);
  const pair = useMemo(() => stock.map((c, i) => tune(c, stages[i])), [stock, stages]);

  // Чого немає в посиланні, беремо з минулого вибору. У виклику другу важливе лише своє авто
  useEffect(() => {
    if (locked) return;
    const known = [mine, rival].map((slug) => cars.some((c) => c.slug === slug));
    const [me, them] = [known[0] ? null : loadSide(0, cars), known[1] ? null : loadSide(1, cars)];
    if (me) setA(pick(me.slug));
    if (them) setB(pick(them.slug));
    // Обрано M3, а типовий суперник теж M3: хай їде 340i
    else if (!known[1] && me?.slug === DEFAULTS[1]) setB(pick(DEFAULTS[0]));
    if (me || them) setStages(([x, y]) => [me?.stage ?? x, them?.stage ?? y]);
    // Вибір, збережений до появи cookie, переноситься в неї: наступного разу сервер намалює його одразу
    if (me) saveSide(0, me);
    if (them) saveSide(1, them);
    // Лише під час відкриття
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Вибір гравця: запам'ятати й прибрати з адреси старе авто, інакше воно повернеться після оновлення. */
  function choose(i: 0 | 1, car: CatalogCar, stage: Stage) {
    if (i) setB(car);
    else setA(car);
    setStages((old) => (i ? [old[0], stage] : [stage, old[1]]));
    saveSide(i, { slug: car.slug, stage });
    const url = new URL(location.href);
    for (const key of i ? ["b", "vs"] : ["a", "my"]) url.searchParams.delete(key);
    if (url.href !== location.href) window.history.replaceState(null, "", url);
  }
  function swap() {
    choose(0, b, stages[1]);
    choose(1, a, stages[0]);
  }
  function take(i: 0 | 1, car: CatalogCar) {
    // Гравець забирає авто суперника: той пересідає на попереднє авто гравця
    if (!i && !challenge && car.slug === b.slug && car.slug !== a.slug) choose(1, a, stages[1]);
    choose(i, car, stages[i]);
  }

  return { a, b, stock, pair, stages, looks, choose, swap, take, takeMine: (look: Look) => choose(0, pick(look.slug), look.stage) };
}
export type Grid = ReturnType<typeof useGrid>;
