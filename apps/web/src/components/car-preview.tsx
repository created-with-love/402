"use client";

import type { CatalogCar } from "@402/core";
import { useEffect, useRef } from "react";
import { title } from "@/lib/car";
import type { Look } from "@/lib/look";
import { drawShowroom } from "./showroom";

/** Намальоване авто на місці: та сама моделька, що їде трасою. */
export function CarPreview({ car, look, className }: { car: CatalogCar; look: Look; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const draw = () => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (!w || !h) return;
      const dpr = Math.min(2, devicePixelRatio);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const g = el.getContext("2d")!;
      g.scale(dpr, dpr);
      drawShowroom(g, w, h, dpr, car, look);
    };
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(el);
    return () => resize.disconnect();
  }, [car, look]);
  return <canvas ref={canvas} role="img" aria-label={`${look.name || "Машина"}: ${title(car)}`} className={`block w-full ${className}`} />;
}
