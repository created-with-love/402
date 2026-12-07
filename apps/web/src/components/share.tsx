"use client";

import { useState } from "react";

/** На телефоні відкриває меню «Поділитися», на комп'ютері копіює посилання. */
export function Share({ path, text, label, copied = "Посилання скопійовано" }: { path: string; text: string; label: string; copied?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");

  async function share() {
    const link = location.origin + path;
    setUrl(link);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        return await navigator.share({ text, url: link });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${link}`);
      setState("copied");
    } catch {
      // Без https буфер недоступний
      setState("manual");
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button onClick={share} className="chip border-accent text-ink">{label}</button>
      <span role="status" className="text-sm text-muted">{state === "copied" && copied}</span>
      {state === "manual" && <input readOnly value={url} aria-label="Посилання" onFocus={(e) => e.target.select()} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" />}
    </div>
  );
}
