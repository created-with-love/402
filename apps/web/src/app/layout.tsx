import type { Metadata } from "next";
import { Exo_2, Manrope } from "next/font/google";
import Link from "next/link";
import { I18n, LangSwitch } from "@/components/i18n";
import { Radio } from "@/components/radio";
import { translator } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { peopleOpen } from "@/lib/people";
import { site } from "@/lib/share-card";
import "./globals.css";

// optional: текст не перебудовується, коли шрифт приходить пізно (рядок із мотором переносився й штовхав картку).
// Шрифти передзавантажені, тож зазвичай встигають; якщо ні, цей перегляд лишається на запасному, наступний уже з кешу
const manrope = Manrope({ subsets: ["latin", "cyrillic"], display: "optional", variable: "--font-manrope" });
const exo = Exo_2({ subsets: ["latin", "cyrillic"], weight: "800", style: "italic", display: "optional", variable: "--font-exo" });

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const tr = translator(lang);
  return {
    metadataBase: new URL("https://drag-402.vercel.app"),
    openGraph: site(lang),
    twitter: { card: "summary_large_image" },
    title: { default: tr("402: дрегрейсинг на реальній фізиці", "402: drag racing on real physics"), template: "%s | 402" },
    description: tr("Обери авто, лови зелений, перемикай передачі: чверть милі на реальній фізиці.", "Pick a car, catch the green, shift by hand: a quarter mile on real physics."),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const tr = translator(lang);
  // suppressHydrationWarning: розширення браузера (LanguageTool тощо) дописують у <html> свої атрибути
  return (
    <html lang={lang} suppressHydrationWarning className={`${manrope.variable} ${exo.variable}`}>
      <body className="overflow-x-clip">
        <I18n lang={lang}>
        <header className="mx-auto flex max-w-6xl items-center gap-x-3 px-4 py-5 sm:gap-x-8 phone:py-2">
          <Link href="/" className="display text-2xl leading-none sm:text-4xl">
            402<span className="text-accent">{tr("м", "m")}</span>
          </Link>
          <nav className="-mx-2 flex text-[13px] font-semibold sm:gap-2 sm:text-sm max-[359px]:text-xs">
            <Link href="/race" className="px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1">{tr("Заїзд", "Race")}</Link>
            <Link href="/day" className="whitespace-nowrap px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1"><span className="hidden sm:inline">{tr("Заїзд дня", "Race of the day")}</span><span className="sm:hidden">{tr("День", "Daily")}</span></Link>
            <Link href="/records" className="px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1"><span className="hidden sm:inline">{tr("Рекорди світу", "World records")}</span><span className="sm:hidden">{tr("Рекорди", "Records")}</span></Link>
            <Link href="/garage" className="px-1.5 py-2 hover:text-accent sm:px-2 phone:py-3 max-[359px]:px-1"><span className="hidden sm:inline">{tr("Мій гараж", "My garage")}</span><span className="sm:hidden">{tr("Гараж", "Garage")}</span></Link>
            {peopleOpen && <Link href="/people" className="hidden px-2 py-2 hover:text-accent md:block">{tr("Авто гравців", "Players' cars")}</Link>}
          </nav>
          {/* Праворуч місце кнопки радіо; на телефоні перемикач у підвалі */}
          <LangSwitch className="ml-auto mr-12 hidden px-2 py-2 sm:block" />
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-12">{children}</main>
        <footer className="border-t border-line">
          <p className="mx-auto max-w-6xl px-4 pb-3 pt-6 text-xs leading-relaxed text-muted">
            {tr(
              "Неофіційний фанатський проєкт, не пов'язаний з автовиробниками. Розгін розрахований моделлю, частина параметрів авто наближена. Технічні дані авто й частина рекордів: Wikipedia,",
              "An unofficial fan project, not affiliated with any car maker. Acceleration is simulated and some car parameters are estimates. Car specs and some records: Wikipedia,",
            )}{" "}
            <span className="whitespace-nowrap">CC BY-SA 4.0.</span>
          </p>
          <nav aria-label={tr("Правова інформація", "Legal")} className="mx-auto flex max-w-6xl flex-wrap gap-x-6 px-4 pb-4 text-xs text-muted">
            <Link href="/terms" className="py-2 underline hover:text-ink">{tr("Умови користування", "Terms of use")}</Link>
            <Link href="/privacy" className="py-2 underline hover:text-ink">{tr("Приватність", "Privacy")}</Link>
            <Link href="/credits" className="py-2 underline hover:text-ink">{tr("Автори фото, музики й звуку", "Photo, music and sound credits")}</Link>
            <LangSwitch className="py-2 sm:hidden" />
          </nav>
        </footer>
        <Radio />
        </I18n>
      </body>
    </html>
  );
}
