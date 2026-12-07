"use client";

import { useEffect, useRef, useState } from "react";
import { type RadioTrack, tracks } from "@/lib/tracks";

const FULL = 0.5;
const DUCKED = FULL * 0.1;

/** Гра повідомляє радіо, що заїзд почався або скінчився. */
export const duckRadio = (on: boolean) => window.dispatchEvent(new CustomEvent("radio-duck", { detail: on }));

export function Radio() {
  const audio = useRef<HTMLAudioElement>(null);
  const [list, setList] = useState<RadioTrack[]>(tracks);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const wanted = useRef(true);
  /** Телефон: підказка з назвою треку під кнопкою, 0 це схована */
  const [tip, setTip] = useState(0);
  useEffect(() => {
    if (!tip) return;
    const timer = setTimeout(() => setTip(0), 5000);
    return () => clearTimeout(timer);
  }, [tip]);
  const track = list[index];

  // Браузер дозволяє звук лише після першої дії користувача
  useEffect(() => {
    const el = audio.current!;
    el.volume = FULL;
    wanted.current = localStorage.getItem("radio") !== "off";
    const first = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-radio]")) return;
      if (wanted.current && el.paused) void el.play().catch(() => {});
    };
    window.addEventListener("click", first, { once: true });

    let timer = 0;
    const duck = (e: Event) => {
      const goal = (e as CustomEvent<boolean>).detail ? DUCKED : FULL;
      const from = el.volume;
      const began = performance.now();
      // Вухо чує відношення гучностей, тож міняємо її в рівних пропорціях, а не на рівні кроки
      const length = goal === DUCKED ? 3000 : 5000;
      window.clearInterval(timer);
      timer = window.setInterval(() => {
        const k = Math.min(1, (performance.now() - began) / length);
        const ease = k * k * (3 - 2 * k);
        el.volume = from * (goal / from) ** ease;
        if (k === 1) window.clearInterval(timer);
      }, 30);
    };
    window.addEventListener("radio-duck", duck);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("click", first);
      window.removeEventListener("radio-duck", duck);
    };
  }, []);

  // Після зміни треку граємо далі, якщо радіо ввімкнене
  const started = useRef(false);
  useEffect(() => {
    if (started.current && wanted.current) void audio.current?.play().catch(() => {});
    started.current = true;
  }, [track.src]);

  const skip = (by: number) => {
    wanted.current = true;
    setIndex((i) => (i + by + list.length) % list.length);
  };

  function toggle() {
    const el = audio.current!;
    wanted.current = el.paused;
    localStorage.setItem("radio", el.paused ? "on" : "off");
    if (el.paused) void el.play().catch(() => {});
    else el.pause();
  }

  function addOwn(files: FileList | null) {
    if (!files?.length) return;
    const own = [...files].map((f) => ({ title: f.name.replace(/\.\w+$/, ""), artist: "Свій трек", src: URL.createObjectURL(f) }));
    wanted.current = true;
    setIndex(0);
    setList((old) => [...own, ...old]);
  }

  const button = "grid size-9 shrink-0 place-items-center rounded-full hover:bg-raised phone:size-11";
  const icon = (d: string) => <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current"><path d={d} /></svg>;
  const PLAY = playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z";
  const NEXT = "M15.5 5H18v14h-2.5zM5 5v14l9.5-7z";
  const file = <input type="file" accept="audio/*" multiple className="sr-only" onChange={(e) => addOwn(e.target.files)} />;

  return (
    <section data-radio aria-label="Радіо">
      <audio ref={audio} src={track.src} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => skip(1)} />

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-panel/95 backdrop-blur phone:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-2">
          <button className={button} onClick={() => skip(-1)} aria-label="Попередній трек">{icon("M6 5h2.5v14H6zM19 5v14L9.5 12z")}</button>
          <button className={`${button} bg-accent text-black hover:bg-accent`} onClick={toggle} aria-label={playing ? "Пауза" : "Грати"}>{icon(PLAY)}</button>
          <button className={button} onClick={() => skip(1)} aria-label="Наступний трек">{icon(NEXT)}</button>
          <p className="ml-2 min-w-0 flex-1 truncate text-sm">
            <b>{track.title}</b> <span className="text-muted">{track.artist}</span>
          </p>
          <label className="chip shrink-0 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-accent">Свої треки{file}</label>
        </div>
      </div>

      {/* Телефон: одна кнопка в шапці, низ екрана лишається грі */}
      <div className="absolute right-4 top-2 z-20 hidden phone:block">
        <button
          className={`${button} border border-line bg-panel`}
          onClick={() => {
            toggle();
            setTip(Date.now());
          }}
          aria-label={playing ? "Зупинити музику" : "Увімкнути музику"}
        >
          {icon(PLAY)}
        </button>
        {/* Ховаємо стилем: поле файлу мусить дожити до вибору треку */}
        <div className={`absolute right-0 top-full mt-2 flex w-64 items-center rounded-2xl border border-line bg-raised py-1 pl-4 pr-1 shadow-xl transition duration-200 ${tip ? "" : "invisible -translate-y-1 opacity-0"}`}>
          <p role="status" className="min-w-0 flex-1 text-sm leading-tight">
            {tip > 0 && (
              <>
                <b className="block truncate">{track.title}</b>
                <span className="block truncate text-xs text-muted">{track.artist}</span>
              </>
            )}
          </p>
          <button
            className={button}
            onClick={() => {
              skip(1);
              setTip(Date.now());
            }}
            aria-label="Наступний трек"
          >
            {icon(NEXT)}
          </button>
          <label className={`${button} cursor-pointer has-focus-visible:outline-2`}>
            <span className="sr-only">Додати свої треки</span>
            {icon("M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z")}
            {file}
          </label>
        </div>
      </div>
    </section>
  );
}
