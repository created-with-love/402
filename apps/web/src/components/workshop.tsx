"use client";

import { type CatalogCar, type Stage, tunable } from "@402/core";
import Link from "next/link";
import { useEffect, useState } from "react";
import { publishCar, removeCar } from "@/app/people/actions";
import { chassis, title } from "@/lib/car";
import { saveSide } from "@/lib/choice";
import type { Text } from "@/lib/i18n";
import { cleanName, encodeLook, kitName, loadMine, type Look, lookParam, type Part, PARTS, plainLook, saveMine } from "@/lib/look";
import { CarPreview } from "./car-preview";
import { Garage } from "./garage";
import { useTr } from "./i18n";
import { Share } from "./share";

const TABS: readonly (readonly [Text, readonly (readonly [Part, Text])[]])[] = [
  [["Фарба", "Paint"], [["paint", ["Колір", "Colour"]], ["finish", ["Покриття", "Finish"]], ["vinyl", ["Вініл", "Vinyl"]], ["stripe", ["Смуга", "Stripe"]], ["roof", ["Дах", "Roof"]]]],
  [["Колеса", "Wheels"], [["size", ["Розмір диска", "Rim size"]], ["rim", ["Диски", "Rims"]], ["rimColor", ["Колір дисків", "Rim colour"]], ["caliper", ["Супорти", "Calipers"]], ["low", ["Посадка", "Ride height"]]]],
  [["Кузов", "Body"], [["kit", ["Пакет", "Body kit"]], ["wing", ["Крило", "Wing"]], ["tint", ["Тонування", "Tint"]], ["exhaust", ["Вихлоп", "Exhaust"]], ["glow", ["Підсвітка", "Underglow"]]]],
];
const TOKEN = "my-car-token";

/** Майстерня: авто з каталогу, власний вигляд та ім'я. Чужа машина з посилання спершу лише показується. */
export function Workshop({ cars, shared, saved = null, canPublish }: { cars: CatalogCar[]; shared: Look | null; saved?: Look | null; canPublish: boolean }) {
  const tr = useTr();
  // saved: моя машина з cookie, тож сервер малює її одразу, а не типову з підміною після завантаження
  const [look, setLook] = useState<Look>(() => shared ?? saved ?? plainLook(cars.find((c) => c.slug === "bmw-3-series-e46-330i")?.slug ?? cars[0].slug));
  const [visiting, setVisiting] = useState(Boolean(shared));
  const [tab, setTab] = useState(0);
  const [picking, setPicking] = useState(false);
  const [story, setStory] = useState("");
  const [owner, setOwner] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const mine = loadMine(cars);
    if (mine && shared && encodeLook(mine) === encodeLook(shared)) setVisiting(false);
    else if (mine && !shared) setLook(mine);
    // Машина, збережена до появи cookie, переноситься в неї
    if (mine) saveMine(mine);
    setToken(localStorage.getItem(TOKEN));
  }, [cars, shared]);

  const car = cars.find((c) => c.slug === look.slug)!;
  /** Кожна зміна одразу зберігається: окремої кнопки немає, тож нічого не загубиться. */
  const change = (next: Partial<Look>) => {
    const made = { ...look, ...next };
    setLook(made);
    saveMine(made);
    // Кнопка «Заїзд» у меню теж має вести до цієї машини
    saveSide(0, made);
  };

  async function publish() {
    setSending(true);
    const answer = await publishCar(encodeLook(look), story, owner).catch(() => ({ ok: false as const, error: tr("Немає зв'язку. Спробуй ще раз.", "No connection. Try again.") }));
    setSending(false);
    if (!answer.ok) return setStatus(answer.error);
    localStorage.setItem(TOKEN, answer.token);
    setToken(answer.token);
    setStatus(tr("Надіслано! Машина з'явиться на сторінці після перевірки.", "Sent! Your car will appear on the page after a review."));
  }

  async function remove() {
    setSending(true);
    const done = await removeCar(token).catch(() => false);
    setSending(false);
    if (!done) return setStatus(tr("Не вдалося прибрати. Спробуй ще раз.", "Could not remove it. Try again."));
    localStorage.removeItem(TOKEN);
    setToken(null);
    setStatus(tr("Машину прибрано зі сторінки гравців.", "Your car is no longer on the players' page."));
  }

  if (visiting)
    return (
      <div className="mx-auto max-w-3xl space-y-5 text-center">
        <h1 className="display text-4xl sm:text-6xl">{look.name || tr("Машина друга", "A friend's car")}</h1>
        <CarPreview car={car} look={look} className="h-64 rounded-2xl sm:h-96" />
        <p className="text-lg text-muted">{title(car)} {chassis(car)}{look.stage ? `, Stage ${look.stage}` : ""}</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link href={`/race?vs=${lookParam(look)}`} className="cta px-10 py-4 text-2xl">{tr("Викликати на 402 м", "Race it over 402 m")}</Link>
          <Link href="/garage" className="chip px-6 py-3 text-base text-ink">{tr("Зібрати свою", "Build your own")}</Link>
        </div>
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-4xl sm:text-6xl">{tr("Мій гараж", "My garage")}</h1>
          <p className="mt-1 text-muted">{tr("Збери свою машину. Вона їхатиме трасою саме такою, і друзі побачать її у виклику.", "Build your car. It looks exactly like this on the track, and friends see it in your challenges.")}</p>
        </div>
        <Link href={`/race?my=${lookParam(look)}`} className="cta px-10 py-3 text-xl">{tr("На заїзд", "Race it")}</Link>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* На телефоні машина лишається на екрані, поки гортаєш деталі */}
        <div className="contents lg:sticky lg:top-4 lg:block lg:space-y-4">
          <div className="sticky top-0 z-10 overflow-hidden rounded-2xl shadow-2xl lg:static">
            <CarPreview car={car} look={look} className="h-52 sm:h-96" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-panel p-4">
            <div>
              <p className="display text-2xl">{title(car)}</p>
              <p className="text-sm text-muted">{chassis(car)} · {car.engine.name}</p>
            </div>
            <button onClick={() => setPicking(true)} className="chip border-accent px-5 py-2 text-ink">{tr("Змінити авто", "Change car")}</button>
          </div>
          <div className="rounded-2xl bg-panel p-4">
            <Share path={`/g/${encodeLook(look)}`} label={tr("Показати другові", "Show a friend")} />
          </div>
        </div>
        <div className="space-y-5 rounded-2xl bg-panel p-4 sm:p-5">
          <label className="block">
            <span className="font-bold">{tr("Ім'я машини або твій нік", "Car name or your nickname")}</span>
            <input value={look.name} onChange={(e) => change({ name: cleanName(e.target.value) })} placeholder={tr("Чорна пантера", "Black Panther")} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-base placeholder:text-muted" />
          </label>
          <div role="group" aria-label={tr("Тюнінг мотора", "Engine tuning")}>
            <p className="mb-2 font-bold">{tr("Мотор", "Engine")}</p>
            <div className="flex flex-wrap gap-2">
              {[tr("Сток", "Stock"), "Stage 1", "Stage 2"].map((name, i) => (
                <button key={name} disabled={i > 0 && !tunable(car)} aria-pressed={look.stage === i} onClick={() => change({ stage: i as Stage })} className="chip disabled:opacity-40">{name}</button>
              ))}
            </div>
          </div>
          <div role="group" aria-label={tr("Розділ", "Section")} className="grid grid-cols-3 gap-1 rounded-xl bg-bg p-1">
            {TABS.map(([name], i) => <button key={i} aria-pressed={tab === i} onClick={() => setTab(i)} className="rounded-lg py-2.5 font-semibold text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg">{tr(...name)}</button>)}
          </div>
          {TABS[tab][1].filter(([part]) => part !== "exhaust" || car.engine.fuel !== "electric").map(([part, label]) => (
            <div key={part} role="group" aria-label={tr(...label)}>
              <p className="mb-2 font-bold">{tr(...label)}{part === "paint" && <span className="font-normal text-muted">: {tr(...PARTS.paint[look.paint][0])}</span>}</p>
              <div className="flex flex-wrap gap-2">
                {PARTS[part].map(([name, value], i) =>
                  part === "paint" ? (
                    <button key={i} aria-pressed={look.paint === i} aria-label={tr(...name)} title={tr(...name)} onClick={() => change({ paint: i })} style={{ background: value! }} className="size-11 rounded-full border-2 border-line aria-pressed:outline-3 aria-pressed:outline-offset-2 aria-pressed:outline-accent" />
                  ) : (
                    <button key={i} aria-pressed={look[part] === i} onClick={() => change({ [part]: i })} className="chip inline-flex items-center gap-2">
                      {value?.startsWith("#") && <span aria-hidden className="size-3.5 rounded-full border border-muted" style={{ background: value }} />}
                      {tr(...(part === "kit" ? kitName(car.make, i) : name))}
                    </button>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      {canPublish && (
        <section className="space-y-4 rounded-2xl border border-accent/60 bg-panel p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="display text-3xl">{tr("Показати всім", "Show everyone")}</h2>
            <Link href="/people" className="underline hover:text-accent">{tr("Авто гравців", "Players' cars")}</Link>
          </div>
          {token ? (
            <button disabled={sending} onClick={remove} className="chip disabled:opacity-50">{tr("Прибрати мою машину зі сторінки", "Remove my car from the page")}</button>
          ) : (
            <>
              <label className="block">
                <span className="text-sm text-muted">{tr("Коротка історія, її побачать усі. Без прізвищ, телефонів і справжніх номерів", "A short story everyone will see. No surnames, phone numbers or real licence plates")}</span>
                <textarea value={story} maxLength={140} rows={2} onChange={(e) => setStory(e.target.value)} placeholder={tr("Брали для роботи, а вийшло як завжди", "It was supposed to be a sensible daily")} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-base placeholder:text-muted" />
              </label>
              <label className="flex items-center gap-3 py-1"><input type="checkbox" checked={owner} onChange={(e) => setOwner(e.target.checked)} className="size-5 accent-accent" /> {tr("Їжджу на такій насправді", "I drive one in real life")}</label>
              <button disabled={sending} onClick={publish} className="cta px-8 py-3 text-xl disabled:opacity-50">{sending ? tr("Надсилаю…", "Sending…") : tr("Надіслати на сторінку", "Send to the page")}</button>
            </>
          )}
          <p role="status" className="min-h-6 text-sm font-semibold">{status}</p>
        </section>
      )}
      {picking && <Garage cars={cars} heading={tr("З чого збираємо?", "Pick a base car")} selected={car} onPick={(c) => change({ slug: c.slug, stage: tunable(c) ? look.stage : 0 })} onClose={() => setPicking(false)} />}
    </div>
  );
}
