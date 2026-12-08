import type { CatalogCar } from "@402/core";
import { modelOf } from "@/lib/car-models";
import { type Look, PAINTS, poseOf } from "@/lib/look";
import { drawModel } from "./draw-car";

/** Авто на місці у світлі гаража. Малює і сторінка, і картинка для соцмереж. */
export function drawShowroom(g: CanvasRenderingContext2D, w: number, h: number, dpr: number, car: CatalogCar, look: Look, room = 0.7) {
  const model = modelOf(car, look.stage, look);
  const scale = Math.min((w * 0.86) / model.length, (h * room) / model.height);
  const ground = h * 0.84;
  const wall = g.createRadialGradient(w / 2, ground, 0, w / 2, ground, w * 0.65);
  wall.addColorStop(0, "#39404f");
  wall.addColorStop(1, "#12141b");
  g.fillStyle = wall;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "rgb(0 0 0 / 0.35)";
  g.fillRect(0, ground - 6, w, h);
  g.save();
  g.translate((w - model.length * scale) / 2, ground);
  g.scale(scale, -scale);
  drawModel(g, model, {
    x: 3, kmh: 0, braking: false, flame: false, res: Math.ceil(scale * dpr), drivetrain: car.drivetrain,
    paint: PAINTS[look.paint][1]!,
    ...poseOf(look, look.stage, car.engine.fuel === "electric", { glow: "#d97706", caliper: "#e0262f" }),
  });
  g.restore();
}
