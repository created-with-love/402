import type { CatalogCar } from "@402/core";

export const hp = (c: CatalogCar) => Math.round(c.engine.powerKw * 1.35962);
export const title = (c: CatalogCar) => `${c.make} ${c.name}`;
