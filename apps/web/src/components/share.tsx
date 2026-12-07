"use client";

import { useRef, useState } from "react";

/** На телефоні відкриває меню «Поділитися», на комп'ютері копіює посилання. */
export function Share({ path, text, label, copied = "Посилання скопійовано", big = false, onShared }: { path: string; text: string; label: string; copied?: string; big?: boolean; onShared?: () => void }) {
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
    const link = location.origin + path;
    setUrl(link);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ text, url: link });
        return true;
      } catch (error) {
        if ((error as Error).name === "AbortError") return false;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${link}`);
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
      <span role="status" className="text-sm text-muted">{state === "copied" && copied}</span>
      {state === "manual" && <input readOnly value={url} aria-label="Посилання" onFocus={(e) => e.target.select()} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" />}
    </div>
  );
}
