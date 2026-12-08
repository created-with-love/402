"use client";

import type { CatalogCar } from "@402/core";
import { useEffect, useRef } from "react";
import { title } from "@/lib/car";
import { modelOf } from "@/lib/car-models";
import { GLOWS, type Look, LOWS, PAINTS } from "@/lib/look";
import { drawModel } from "./draw-car";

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
      const model = modelOf(car, look.stage, look);
      const scale = Math.min((w * 0.86) / model.length, (h * 0.7) / model.height);
      const ground = h * 0.84;
      const wall = g.createRadialGradient(w / 2, ground, 0, w / 2, ground, w * 0.65);
      wall.addColorStop(0, "#39404f");
      wall.addColorStop(1, "#12141b");
      g.fillStyle = wall;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgb(0 0 0 / 0.35)";
      g.fillRect(0, ground - 6, w, h);
      g.translate((w - model.length * scale) / 2, ground);
      g.scale(scale, -scale);
      drawModel(g, model, {
        x: 3, kmh: 0, braking: false, flame: false, res: Math.ceil(scale * dpr), drivetrain: car.drivetrain,
        paint: PAINTS[look.paint][1]!,
        glow: GLOWS[look.glow][1] ?? "#d97706",
        caliper: "#e0262f",
        low: (car.engine.fuel === "electric" ? 0 : look.stage * 0.022) + Number(LOWS[look.low][1]),
      });
    };
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(el);
    return () => resize.disconnect();
  }, [car, look]);
  return <canvas ref={canvas} role="img" aria-label={`${look.name || "Машина"}: ${title(car)}`} className={`block w-full ${className}`} />;
}
