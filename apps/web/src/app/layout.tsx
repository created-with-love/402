import type { Metadata } from "next";
import { Exo_2, Manrope } from "next/font/google";
import Link from "next/link";
import { Radio } from "@/components/radio";
import { peopleOpen } from "@/lib/people";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-manrope" });
const exo = Exo_2({ subsets: ["latin", "cyrillic"], weight: "800", style: "italic", variable: "--font-exo" });

export const metadata: Metadata = {
  metadataBase: new URL("https://drag-402.vercel.app"),
  openGraph: { siteName: "402м", locale: "uk_UA", type: "website" },
  twitter: { card: "summary_large_image" },
  title: { default: "402: дрегрейсинг на реальній фізиці", template: "%s | 402" },
  description: "Обери авто, лови зелений, перемикай передачі: чверть милі на реальній фізиці.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // suppressHydrationWarning: розширення браузера (LanguageTool тощо) дописують у <html> свої атрибути
  return (
    <html lang="uk" suppressHydrationWarning className={`${manrope.variable} ${exo.variable}`}>
      <body className="overflow-x-clip">
        <header className="mx-auto flex max-w-6xl items-center gap-x-3 px-4 py-5 sm:gap-x-8 phone:py-2">
          <Link href="/" className="display text-2xl leading-none sm:text-4xl">
            402<span className="text-accent">м</span>
          </Link>
          <nav className="-mx-2 flex text-[13px] font-semibold sm:gap-2 sm:text-sm max-[359px]:text-xs">
            <Link href="/race" className="px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1">Заїзд</Link>
            <Link href="/day" className="whitespace-nowrap px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1"><span className="hidden sm:inline">Заїзд дня</span><span className="sm:hidden">День</span></Link>
            <Link href="/records" className="px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1">Рекорди<span className="hidden sm:inline"> світу</span></Link>
            <Link href="/garage" className="px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1"><span className="hidden sm:inline">Мій гараж</span><span className="sm:hidden">Гараж</span></Link>
            {peopleOpen && <Link href="/people" className="hidden px-2 py-2 hover:text-accent md:block">Авто гравців</Link>}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-12">{children}</main>
        <footer className="border-t border-line">
          <p className="mx-auto max-w-6xl px-4 pb-3 pt-6 text-xs leading-relaxed text-muted">
            Неофіційний фанатський проєкт, не пов&apos;язаний з автовиробниками. Розгін розрахований моделлю, частина
            параметрів авто наближена. Технічні дані авто й частина рекордів: Wikipedia, <span className="whitespace-nowrap">CC BY-SA 4.0.</span>
          </p>
          <nav aria-label="Правова інформація" className="mx-auto flex max-w-6xl flex-wrap gap-x-6 px-4 pb-4 text-xs text-muted">
            <Link href="/terms" className="py-2 underline hover:text-ink">Умови користування</Link>
            <Link href="/privacy" className="py-2 underline hover:text-ink">Приватність</Link>
            <Link href="/credits" className="py-2 underline hover:text-ink">Автори фото, музики й звуку</Link>
          </nav>
        </footer>
        <Radio />
      </body>
    </html>
  );
}
