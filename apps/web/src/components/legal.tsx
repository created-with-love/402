import type { ReactNode } from "react";
import { getTr } from "@/lib/i18n-server";

const contact = process.env.NEXT_PUBLIC_CONTACT;

/** Спільний вигляд умов і приватності. */
export async function Legal({ title, children }: { title: string; children: ReactNode }) {
  const tr = await getTr();
  return (
    <article className="max-w-2xl leading-relaxed text-muted [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="display text-4xl text-ink">{title}</h1>
      <p>{tr("Чинно з 8 грудня 2026 року.", "In force since 8 December 2026.")}</p>
      {children}
      {contact && (
        <>
          <h2>{tr("Зв'язок", "Contact")}</h2>
          <p><a href={contact.includes("@") ? `mailto:${contact}` : contact}>{contact}</a></p>
        </>
      )}
    </article>
  );
}
