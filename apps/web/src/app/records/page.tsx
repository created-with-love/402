import type { Metadata } from "next";
import Link from "next/link";
import { NoCatalog } from "@/components/no-catalog";
import { RecordsTable } from "@/components/records-table";
import { getRecords } from "@/lib/api";
import type { Text } from "@/lib/i18n";
import { getTr } from "@/lib/i18n-server";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTr())("Рекорди світу", "World records") });

const METRICS: Record<string, Text> = { "402": ["402 м", "402 m"], "0-100": ["0-100", "0-100"], "0-200": ["0-200", "0-200"], "100-200": ["100-200", "100-200"] };
const CLASSES: Record<string, Text> = { stock: ["Сток", "Stock"], tuned: ["Тюнінг", "Tuned"] };
type Search = Promise<{ metric?: string | string[]; class?: string | string[] }>;

const choose = (options: object, value: unknown, fallback: string) => (typeof value === "string" && Object.hasOwn(options, value) ? value : fallback);

export default async function Records({ searchParams }: { searchParams: Search }) {
  const tr = await getTr();
  const query = await searchParams;
  const metric = choose(METRICS, query.metric, "402");
  const cls = choose(CLASSES, query.class, "stock");
  const rows = await getRecords(metric, cls);

  const tab = (label: string, m: string, c: string, active: boolean) => (
    <Link
      key={label}
      href={`/records?metric=${m}&class=${c}`}
      aria-current={active ? "page" : undefined}
      className="chip"
    >
      {label}
    </Link>
  );

  return (
    <>
      <h1 className="display mb-5 text-4xl sm:text-5xl">{tr("Найшвидші авто світу", "The fastest cars in the world")}</h1>
      <div className="mb-3 flex flex-wrap gap-x-6 gap-y-3">
        <nav aria-label={tr("Клас", "Class")} className="flex gap-2">
          {Object.entries(CLASSES).map(([key, label]) => tab(tr(...label), metric, key, key === cls))}
        </nav>
        <nav aria-label={tr("Показник", "Metric")} className="flex flex-wrap gap-2 phone:scroller">
          {Object.entries(METRICS).map(([key, label]) => tab(tr(...label), key, cls, key === metric))}
        </nav>
      </div>
      {rows?.length ? <RecordsTable rows={rows} /> : <NoCatalog />}
    </>
  );
}
