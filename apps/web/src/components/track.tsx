"use client";

import type { CatalogCar, Stage, Weather } from "@402/core";
import { useEffect, useRef } from "react";
import type { Look } from "@/lib/look";
import { useTr } from "./i18n";
import { Scene, type TrackCar } from "./scene";

export type { TrackCar };

interface Props {
  cars: CatalogCar[];
  stages?: readonly Stage[];
  looks?: readonly (Look | null | undefined)[];
  state: TrackCar[];
  weather: Weather;
  colors: readonly string[];
  /** Показ на головній: вищий кадр, підписи без «Ти» і «Суперник» */
  demo?: boolean;
  /** Змінюється на кожній ідеальній передачі */
  perfect?: number;
  /** Конфеті лише переможцю */
  confetti?: boolean;
}

/** Нічна траса збоку. Малює сама, раз на кадр, бо глядачі рухаються й тоді, коли авто стоять. */
export function Track({ cars, stages, looks, perfect, state, weather, colors, demo = false, confetti = demo }: Props) {
  const tr = useTr();
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ cars, stages, looks, perfect, state, weather, demo, confetti, tr });
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    view.current = { cars, stages, looks, perfect, state, weather, demo, confetti, tr };
    redraw.current?.();
  }, [cars, stages, looks, perfect, state, weather, demo, confetti, tr]);

  useEffect(() => {
    const el = canvas.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new Scene(el, calm);
    const style = getComputedStyle(el);
    const palette = colors.map((c) => style.getPropertyValue(c.slice(4, -1)).trim());
    const draw = () => scene.draw({ ...view.current, colors: palette }, performance.now() / 1000);
    const resize = new ResizeObserver(draw);
    resize.observe(el);
    if (calm) {
      redraw.current = draw;
      return () => {
        redraw.current = null;
        resize.disconnect();
      };
    }
    let raf = 0;
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    // Поза екраном не малюємо, щоб не гріти телефон
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) raf = requestAnimationFrame(loop);
    });
    seen.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      resize.disconnect();
    };
  }, [colors]);

  return <canvas ref={canvas} role="img" aria-label={tr("Траса", "Track")} className={`block w-full ${demo ? "h-64 sm:h-96 flat:h-64" : "h-64 sm:h-[clamp(14rem,calc(100svh-33rem),22rem)] phone:h-[calc(100svh-27rem)] phone:max-h-80 phone:min-h-44 flat:h-[calc(100svh-13rem)] flat:min-h-32"}`} />;
}
