import type { CatalogCar } from "@402/core";
import type { Text, Tr } from "./i18n";

export const hp = (c: CatalogCar) => Math.round(c.engine.powerKw * 1.35962);
/** «M40i» чи «2.0 TFSI» без моделі нічого не кажуть, а «340i» і «RS6» кажуть. */
export const title = (c: CatalogCar) => `${c.make} ${/^[AQX]\d$/.test(c.model) && !c.name.includes(c.model) && !/^R?S\d/.test(c.name) ? `${c.model} ` : ""}${c.name}`;
/** BMW 3 Series це «3 серія» */
export const modelName = (c: CatalogCar, tr: Tr) => tr(c.model.replace(/^(\d) Series$/, "$1 серія"), c.model);
export const DRIVE: Record<CatalogCar["drivetrain"], Text> = { RWD: ["задній", "rear-wheel"], FWD: ["передній", "front-wheel"], AWD: ["повний", "all-wheel"] };
/** Довга база 7 серії: 750iL, 740Li, 730Ld, ActiveHybrid 7L */
export const isLong = (c: CatalogCar) => c.model === "7 Series" && /\di?L/.test(c.name);
export const fullTitle = (c: CatalogCar) => `${title(c)} (${c.generation})`;
