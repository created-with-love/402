import type { Metadata } from "next";
import Link from "next/link";
import { RecordsTable } from "@/components/records-table";
import { getRecords } from "@/lib/api";

export const metadata: Metadata = { title: "Рекорди світу" };

const METRICS = { "402": "402 м", "0-100": "0-100", "0-200": "0-200", "100-200": "100-200" } as const;
const CLASSES = { stock: "Сток", tuned: "Тюнінг" } as const;
type Search = Promise<{ metric?: string | string[]; class?: string | string[] }>;

const choose = <T extends object>(options: T, value: unknown, fallback: keyof T) =>
  typeof value === "string" && Object.hasOwn(options, value) ? (value as keyof T) : fallback;

export default async function Records({ searchParams }: { searchParams: Search }) {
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
      <h1 className="display mb-5 text-4xl sm:text-5xl">Найшвидші авто світу</h1>
      <div className="mb-3 flex flex-wrap gap-x-6 gap-y-3">
        <nav aria-label="Клас" className="flex gap-2">
          {Object.entries(CLASSES).map(([key, label]) => tab(label, metric, key, key === cls))}
        </nav>
        <nav aria-label="Показник" className="flex flex-wrap gap-2 phone:scroller">
          {Object.entries(METRICS).map(([key, label]) => tab(label, key, cls, key === metric))}
        </nav>
      </div>
      {rows?.length ? <RecordsTable rows={rows} /> : <p>Рекорди недоступні. Перевір, чи запущений API і чи заповнена база.</p>}
    </>
  );
}
