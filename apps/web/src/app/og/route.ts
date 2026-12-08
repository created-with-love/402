import { join } from "node:path";
import { decodeDuel } from "@402/core";
import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
import { canvases } from "@/components/draw-car";
import { drawShowroom } from "@/components/showroom";
import { getCars } from "@/lib/api";
import { toLang, translator } from "@/lib/i18n";
import { SKIES } from "@/lib/weather";
import { chassis, hp, title } from "@/lib/car";
import { decodeLook, plainLook } from "@/lib/look";

const W = 1200;
const H = 630;

// Кузов малює той самий код, що й у браузері
Object.assign(globalThis, { Path2D });
canvases.create = (w, h) => createCanvas(w, h) as unknown as HTMLCanvasElement;
GlobalFonts.registerFromPath(join(process.cwd(), "assets/exo2-italic-800.ttf"), "Exo402");
GlobalFonts.registerFromPath(join(process.cwd(), "assets/manrope-700.ttf"), "Manrope");

/** Картинка посилання: машина з «Мого гаража» або виклик із часом. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  // Старі посилання без мови були українські
  const lang = toLang(query.get("lang")) ?? "uk";
  const tr = translator(lang);
  const cars = (await getCars(lang)) ?? [];
  const code = query.get("d");
  const duel = code ? decodeDuel(code, cars) : null;
  const given = decodeLook(query.get("car"), cars);
  const look = duel ? (given?.slug === duel.slug ? { ...given, stage: duel.stage } : { ...plainLook(duel.slug), stage: duel.stage }) : given;
  const car = look && cars.find((c) => c.slug === look.slug);
  if (!car) return new Response("Not found", { status: 404 });

  const canvas = createCanvas(W, H);
  const g = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  drawShowroom(g, W, H, 1, car, look, 0.54);
  const shade = g.createLinearGradient(0, 0, 0, 210);
  shade.addColorStop(0, "rgb(8 9 12 / 0.85)");
  shade.addColorStop(1, "rgb(8 9 12 / 0)");
  g.fillStyle = shade;
  g.fillRect(0, 0, W, 210);
  const text = (value: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left", max = W - 112) => {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(value, x, y, max);
  };
  const details = `${title(car)} ${chassis(car)}, ${hp(car)} ${tr("к.с.", "hp")}${look.stage ? `, Stage ${look.stage}` : ""}${duel?.weather && duel.weather !== "clear" ? `, ${tr(...SKIES[duel.weather].name).toLowerCase()}` : ""}`;
  text(duel ? `${tr("Побий", "Beat")} ${duel.total.toFixed(2)} ${tr("с", "s")}` : look.name || title(car), 56, 104, "78px Exo402", duel ? "#ff5a1f" : "#f3f4f8");
  text(duel && look.name ? `${look.name}, ${details}` : details, 58, 152, "30px Manrope", "#c5cad6");
  text(tr("402м", "402m"), 56, 598, "44px Exo402", "#ff5a1f");
  text(duel ? tr("Приймай виклик", "Take the challenge") : tr("Виклич на чверть милі", "Race it over a quarter mile"), W - 56, 596, "28px Manrope", "#f3f4f8", "right", 600);
  return new Response(new Uint8Array(await canvas.encode("jpeg", 88)), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
}
