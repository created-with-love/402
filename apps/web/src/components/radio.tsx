"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { type RadioTrack, tracks } from "@/lib/tracks";
import { useTr } from "./i18n";

const FULL = 0.5;
/** У гаражі музика вмикається сама, тож грає неголосно */
const QUIET = 0.18;
const SILENT = 0.005;
const GARAGE = "/garage";

/** Поки відкритий заїзд, радіо мовчить і сховане (див. globals.css): там грають мотори й діджей. */
let held = false;
export function holdRadio(on: boolean) {
  held = on;
  window.dispatchEvent(new Event("radio-hold"));
}

const memory = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Без сховища вибір живе, поки відкрита сторінка
    }
  },
};

export function Radio() {
  const tr = useTr();
  const path = usePathname();
  const audio = useRef<HTMLAudioElement>(null);
  const [list, setList] = useState<RadioTrack[]>(tracks);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** Має грати, щойно це можливо */
  const wanted = useRef(false);
  /** Музику ввімкнули кнопкою, а не гараж */
  const chosen = useRef(false);
  const place = useRef(path);
  const volume = useRef(FULL);
  const timer = useRef(0);
  const boost = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);
  /** Підказка з назвою треку під кнопкою, 0 це схована */
  const [tip, setTip] = useState(0);
  useEffect(() => {
    if (!tip) return;
    const hide = setTimeout(() => setTip(0), 5000);
    return () => clearTimeout(hide);
  }, [tip]);
  const track = list[index];

  const setVolume = useCallback((value: number) => {
    volume.current = value;
    if (boost.current) boost.current.gain.gain.value = value;
    else audio.current!.volume = value;
  }, []);

  /** Вухо чує відношення гучностей, тож міняємо її в рівних пропорціях, а не на рівні кроки. */
  const fade = useCallback((goal: number, length: number, then?: () => void) => {
    const from = volume.current;
    const began = performance.now();
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - began) / length);
      setVolume(from * (goal / from) ** (k * k * (3 - 2 * k)));
      if (k < 1) return;
      window.clearInterval(timer.current);
      then?.();
    }, 30);
  }, [setVolume]);

  const level = () => (place.current === GARAGE || !chosen.current ? QUIET : FULL);

  const play = useCallback(async () => {
    const el = audio.current!;
    if (held) return;
    const fresh = el.paused;
    window.clearInterval(timer.current);
    if (fresh) setVolume(SILENT);
    try {
      await el.play();
      // iPhone не дає сторінці міняти гучність елемента, там її тримає Web Audio. Лише після дозволу на звук
      if (!boost.current && Math.abs(el.volume - volume.current) > 0.01) {
        const ctx = new AudioContext();
        const gain = new GainNode(ctx, { gain: volume.current });
        ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination);
        boost.current = { ctx, gain };
      }
      void boost.current?.ctx.resume();
      if (held) el.pause();
      else fade(level(), fresh ? 1500 : 600);
    } catch {
      // Браузер чекає на першу дію: спробуємо після неї
    }
  }, [fade, setVolume]);

  useEffect(() => {
    const el = audio.current!;
    chosen.current = memory.get("radio") === "on";
    wanted.current ||= chosen.current;
    // Браузер дозволяє звук лише після першої дії
    const first = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-radio]")) return;
      if (wanted.current && el.paused) void play();
    };
    const hold = () => {
      if (!held) return void (wanted.current && play());
      if (el.paused) return;
      fade(SILENT, 700, () => el.pause());
    };
    window.addEventListener("click", first);
    window.addEventListener("keydown", first);
    window.addEventListener("radio-hold", hold);
    return () => {
      window.clearInterval(timer.current);
      window.removeEventListener("click", first);
      window.removeEventListener("keydown", first);
      window.removeEventListener("radio-hold", hold);
    };
  }, [play, fade]);

  // Гараж вмикає музику сам, якщо її там не вимкнули. На інших сторінках вона грає далі
  useEffect(() => {
    place.current = path;
    if (path === GARAGE && memory.get("garage-music") !== "off") wanted.current = true;
    if (wanted.current) void play();
  }, [path, play]);

  // Після зміни треку граємо далі, якщо радіо ввімкнене
  const started = useRef(false);
  useEffect(() => {
    if (started.current && wanted.current) void play();
    started.current = true;
  }, [track.src, play]);

  function choose(on: boolean) {
    wanted.current = chosen.current = on;
    memory.set("radio", on ? "on" : "off");
    if (on || path === GARAGE) memory.set("garage-music", on ? "on" : "off");
  }

  const next = () => setIndex((i) => (i + 1) % list.length);

  function toggle() {
    const el = audio.current!;
    choose(el.paused);
    if (el.paused) void play();
    else el.pause();
  }

  function addOwn(files: FileList | null) {
    if (!files?.length) return;
    const own = [...files].map((f) => ({ title: f.name.replace(/\.\w+$/, ""), artist: tr("Свій трек", "Your track"), src: URL.createObjectURL(f) }));
    choose(true);
    setIndex(0);
    setList((old) => [...own, ...old]);
  }

  const button = "grid size-9 shrink-0 place-items-center rounded-full hover:bg-raised phone:size-11";
  const icon = (d: string) => <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current"><path d={d} /></svg>;
  const PLAY = playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z";
  const NEXT = "M15.5 5H18v14h-2.5zM5 5v14l9.5-7z";

  return (
    <section data-radio aria-label={tr("Радіо", "Radio")}>
      <audio ref={audio} src={track.src} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={next} />

      {/* Одна кнопка в шапці: низ екрана лишається грі */}
      <div className="absolute right-[max(1rem,calc(50%-35rem))] top-5 z-20 phone:right-4 phone:top-2">
        <button
          className={`${button} border border-line bg-panel`}
          onClick={() => {
            toggle();
            setTip(Date.now());
          }}
          aria-label={playing ? tr("Зупинити музику", "Stop the music") : tr("Увімкнути музику", "Play music")}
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
              choose(true);
              next();
              setTip(Date.now());
            }}
            aria-label={tr("Наступний трек", "Next track")}
          >
            {icon(NEXT)}
          </button>
          <label className={`${button} cursor-pointer has-focus-visible:outline-2`}>
            <span className="sr-only">{tr("Додати свої треки", "Add your own tracks")}</span>
            {icon("M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z")}
            <input type="file" accept="audio/*" multiple className="sr-only" onChange={(e) => addOwn(e.target.files)} />
          </label>
        </div>
      </div>
    </section>
  );
}
