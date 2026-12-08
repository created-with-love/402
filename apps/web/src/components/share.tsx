"use client";

import { useRef, useState } from "react";
import { useLang, useTr } from "./i18n";

/** На телефоні відкриває меню «Поділитися», на комп'ютері копіює посилання. */
export function Share({ path, text, label, copied, big = false, onShared }: { path: string; /** Без тексту надсилається саме посилання: решту покаже його картка */ text?: string; label: string; copied?: string; big?: boolean; onShared?: () => void }) {
  const tr = useTr();
  const lang = useLang();
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");

  // Друге натискання, поки меню відкрите, дало б помилку браузера
  const pending = useRef(false);

  async function share() {
    if (pending.current) return;
    pending.current = true;
    try {
      if (await send()) onShared?.();
    } finally {
      pending.current = false;
    }
  }

  async function send() {
    // Українську картку в чаті просить посилання: бот месенджера не знає, якою мовою грає автор
    const link = location.origin + path + (lang === "uk" ? `${path.includes("?") ? "&" : "?"}lang=uk` : "");
    setUrl(link);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share(text ? { text, url: link } : { url: link });
        return true;
      } catch (error) {
        if ((error as Error).name === "AbortError") return false;
      }
    }
    try {
      await navigator.clipboard.writeText(text ? `${text} ${link}` : link);
      setState("copied");
    } catch {
      // Без https буфер недоступний
      setState("manual");
    }
    return true;
  }

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button onClick={share} className={big ? "cta px-8 py-3 text-xl" : "chip border-accent text-ink"}>{label}</button>
      <span role="status" className="text-sm text-muted">{state === "copied" && (copied ?? tr("Посилання скопійовано", "Link copied"))}</span>
      {state === "manual" && <input readOnly value={url} aria-label={tr("Посилання", "Link")} onFocus={(e) => e.target.select()} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" />}
    </div>
  );
}
