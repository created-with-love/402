import type { Metadata } from "next";
import Link from "next/link";
import { getTr } from "@/lib/i18n-server";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTr())("Сторінки немає", "Page not found") });

export default async function NotFound() {
  const tr = await getTr();
  return (
    <section className="py-16 text-center">
      <h1 className="display text-4xl sm:text-5xl">{tr("Тут траси немає", "No track here")}</h1>
      <p className="mb-8 mt-3 text-muted">{tr("Помилка 404: такої сторінки не існує.", "Error 404: this page does not exist.")}</p>
      <Link href="/race" className="cta inline-block px-12 py-4 text-2xl">{tr("На старт", "To the start")}</Link>
    </section>
  );
}
