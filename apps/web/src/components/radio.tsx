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

  const button = "grid size-9 shrink-0 place-items-center rounded-full hover:bg-raised";
  return (
    <section data-radio aria-label="Радіо" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-panel/95 backdrop-blur">
      <audio ref={audio} src={track.src} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => skip(1)} />
      <div className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-2">
        <button className={button} onClick={() => skip(-1)} aria-label="Попередній трек">
          <svg viewBox="0 0 24 24" className="size-5 fill-current"><path d="M6 5h2.5v14H6zM19 5v14L9.5 12z" /></svg>
        </button>
        <button className={`${button} bg-accent text-black hover:bg-accent`} onClick={toggle} aria-label={playing ? "Пауза" : "Грати"}>
          <svg viewBox="0 0 24 24" className="size-5 fill-current"><path d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"} /></svg>
        </button>
        <button className={button} onClick={() => skip(1)} aria-label="Наступний трек">
          <svg viewBox="0 0 24 24" className="size-5 fill-current"><path d="M15.5 5H18v14h-2.5zM5 5v14l9.5-7z" /></svg>
        </button>
        <p className="ml-2 min-w-0 flex-1 text-xs sm:truncate sm:text-sm">
          <span className="block truncate font-bold sm:inline">{track.title}</span> <span className="block truncate text-muted sm:inline">{track.artist}</span>
        </p>
        <label className="chip shrink-0 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-accent max-sm:grid max-sm:size-9 max-sm:place-items-center max-sm:p-0">
          <span className="max-sm:sr-only">Свої треки</span>
          <span aria-hidden className="text-xl leading-none sm:hidden">+</span>
          <input type="file" accept="audio/*" multiple className="sr-only" onChange={(e) => addOwn(e.target.files)} />
        </label>
      </div>
    </section>
  );
}
