import type { CatalogCar } from "@402/core";
import credits from "./photos.json";

export interface Photo {
  src: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  page: string;
}

const all = credits as Record<string, Omit<Photo, "src">>;

export const photos: Photo[] = Object.entries(all).map(([key, p]) => ({ src: `/cars/${key}.webp`, ...p }));

export const photoSrc = (key: string | null) => (key && key in all ? `/cars/${key}.webp` : null);

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const carKey = (car: CatalogCar) => slug(`${car.make}-${car.model}-${car.generation}`);

/** Одне фото на покоління, тож 320i і 340i мають спільне. */
export function carPhoto(car: CatalogCar) {
  const key = carKey(car);
  return { src: photoSrc(key), credit: all[key] };
}

/** Зменшена копія для списку: 480×300, близько 20 КБ. */
export const carThumb = (car: CatalogCar) => carPhoto(car).src?.replace("/cars/", "/cars/thumb/");
