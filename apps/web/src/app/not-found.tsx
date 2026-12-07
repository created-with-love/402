import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Сторінки немає" };

export default function NotFound() {
  return (
    <section className="py-16 text-center">
      <h1 className="display text-4xl sm:text-5xl">Тут траси немає</h1>
      <p className="mb-8 mt-3 text-muted">Помилка 404: такої сторінки не існує.</p>
      <Link href="/race" className="cta inline-block px-12 py-4 text-2xl">На старт</Link>
    </section>
  );
}
