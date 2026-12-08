import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Workshop } from "@/components/workshop";
import { getCars } from "@/lib/api";
import { decodeLook } from "@/lib/look";
import { peopleOpen } from "@/lib/people";
import { carCard } from "@/lib/share-card";

type Params = Promise<{ code: string }>;

async function open(params: Params) {
  const cars = (await getCars()) ?? [];
  const { code } = await params;
  // Месенджери інколи кодують «~»; зіпсований код просто не відкриється
  const look = decodeLook(code.replace(/%7E/gi, "~"), cars);
  return { cars, look, car: cars.find((c) => c.slug === look?.slug) };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { look, car } = await open(params);
  return look && car ? carCard(look, car) : {};
}

/** Коротке посилання на чужу машину. */
export default async function SharedCar({ params }: { params: Params }) {
  const { cars, look } = await open(params);
  if (!look) redirect("/garage");
  return <Workshop cars={cars} shared={look} canPublish={peopleOpen} />;
}
