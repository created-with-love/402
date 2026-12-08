"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import { type Lang, LANG_COOKIE, translator } from "@/lib/i18n";

const LangContext = createContext<Lang>("en");

export const I18n = ({ lang, children }: { lang: Lang; children: ReactNode }) => <LangContext value={lang}>{children}</LangContext>;
export const useLang = () => useContext(LangContext);
export function useTr() {
  const lang = useLang();
  return useMemo(() => translator(lang), [lang]);
}

export function LangSwitch({ className = "" }: { className?: string }) {
  const next = useLang() === "uk" ? "en" : "uk";
  return (
    <button
      lang={next}
      aria-label={next === "uk" ? "Перейти на українську" : "Switch to English"}
      onClick={() => {
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        location.reload();
      }}
      className={`text-xs font-bold text-muted hover:text-ink ${className}`}
    >
      {next === "uk" ? "УКР" : "EN"}
    </button>
  );
}
