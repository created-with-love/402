import type { Metadata } from "next";
import { crowd, licenseUrl, party, recordings } from "@/lib/audio-credits";
import { getTr } from "@/lib/i18n-server";
import { type Photo, photos } from "@/lib/photos";
import { tracks } from "@/lib/tracks";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTr())("Автори", "Credits") });

function Photos({ list, unknown }: { list: Photo[]; unknown: string }) {
  return (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => (
          <li key={p.src} className="flex gap-3 rounded-xl bg-panel p-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-lg object-contain" />
            <div className="min-w-0">
              <a href={p.page} target="_blank" rel="noreferrer" className="line-clamp-2 break-words underline decoration-line underline-offset-4">{p.title}</a>
              <p className="break-words text-muted">{p.author || unknown}</p>
              {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer" className="text-muted underline">{p.license}</a> : <span className="text-muted">{p.license}</span>}
            </div>
          </li>
        ))}
      </ul>
  );
}

const link = "underline decoration-line underline-offset-4";

export default async function Credits() {
  const tr = await getTr();
  return (
    <div className="space-y-12">
      <h1 className="display text-4xl">{tr("Автори", "Credits")}</h1>

      <section>
        <h2 className="display mb-2 text-2xl">{tr("Музика", "Music")}</h2>
        <p className="max-w-2xl text-muted">
          {tracks.map((t) => t.title).join(", ")}: Kevin MacLeod (<a href="https://incompetech.com" target="_blank" rel="noreferrer" className={link}>incompetech.com</a>),{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className={link}>CC BY 4.0</a>. {tr("Перекодовано в AAC, у Chill Wave додано плавний вступ і зменшено гучність.", "Re-encoded to AAC; Chill Wave has an added fade-in and lower volume.")}
        </p>
        <p className="mt-4 max-w-2xl text-muted">{tr("House біля сцени на фініші, з Wikimedia Commons. Ми вирізали фрагменти, вирівняли гучність і приглушуємо їх здалеку; фрагменти лишаються під ліцензією оригіналу.", "House by the stage at the finish, from Wikimedia Commons. We cut excerpts, levelled the volume and muffle them at a distance; the excerpts stay under the original licence.")}</p>
        <ul className="mt-3 space-y-1 text-sm">
          {party.map((r) => (
            <li key={r.page}><a href={r.page} target="_blank" rel="noreferrer" className={link}>{r.title}</a> <span className="text-muted">{r.author}, {licenseUrl(r.license) ? <a href={licenseUrl(r.license)} target="_blank" rel="noreferrer" className={link}>{r.license}</a> : r.license}</span></li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="display mb-2 text-2xl">{tr("Звук двигунів", "Engine sounds")}</h2>
        <p className="max-w-2xl text-muted">
          {tr("Записи з Wikimedia Commons", "Recordings from Wikimedia Commons")}, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer" className={link}>CC BY 3.0</a>. {tr("Ми вирізали фрагменти, вирівняли гучність і змінюємо висоту тону під оберти.", "We cut excerpts, levelled the volume and shift the pitch to match the revs.")}
        </p>
        <ul className="mt-3 space-y-1 text-sm">
          {recordings.map((r) => (
            <li key={r.page}><a href={r.page} target="_blank" rel="noreferrer" className={link}>{r.title}</a> <span className="text-muted">{r.author}</span></li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="display mb-2 text-2xl">{tr("Звук натовпу", "Crowd sounds")}</h2>
        <p className="max-w-2xl text-muted">{tr("Записи з Wikimedia Commons. Ми вирізали фрагменти, вирівняли гучність і трохи змінюємо висоту; фрагменти лишаються під ліцензією оригіналу.", "Recordings from Wikimedia Commons. We cut excerpts, levelled the volume and shift the pitch slightly; the excerpts stay under the original licence.")}</p>
        <ul className="mt-3 space-y-1 text-sm">
          {crowd.map((r) => (
            <li key={r.page}><a href={r.page} target="_blank" rel="noreferrer" className={link}>{r.title}</a> <span className="text-muted">{r.author}, {licenseUrl(r.license) ? <a href={licenseUrl(r.license)} target="_blank" rel="noreferrer" className={link}>{r.license}</a> : r.license}</span></li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="display mb-2 text-2xl">{tr("Фото", "Photos")}</h2>
        <p className="mb-5 max-w-2xl text-muted">{tr("Усі знімки з Wikimedia Commons. Ми зменшили їх і показуємо кадрованими; ліцензія кожного фото лишається його власною.", "All pictures are from Wikimedia Commons. We resized them and show them cropped; each photo keeps its own licence.")}</p>
        <Photos list={photos} unknown={tr("Автор невідомий", "Unknown author")} />
      </section>
    </div>
  );
}
