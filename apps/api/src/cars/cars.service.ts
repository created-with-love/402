import type { CatalogCar, CurvePoint } from '@402/core';
import { sortCars } from '@402/core/catalog';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.module';

const include = {
  engine: true,
  gearbox: true,
  generation: { include: { model: { include: { make: true } } } },
} satisfies Prisma.VariantInclude;

type Row = Prisma.VariantGetPayload<{ include: typeof include }>;

function toCar(row: Row): CatalogCar {
  const { generation, generationId, engineCode, gearboxCode, factoryZeroTo100, factoryZeroTo200, engine, ...rest } = row;
  return {
    ...rest,
    make: generation.model.make.name,
    model: generation.model.name,
    generation: generation.code,
    engine: { ...engine, curve: engine.curve as unknown as CurvePoint[] },
    factory: { zeroTo100: factoryZeroTo100, zeroTo200: factoryZeroTo200 ?? undefined },
  };
}

@Injectable()
export class CarsService {
  constructor(private readonly db: PrismaService) {}

  async list(): Promise<CatalogCar[]> {
    return sortCars((await this.db.variant.findMany({ include })).map(toCar));
  }

  async get(slug: string): Promise<CatalogCar> {
    const row = await this.db.variant.findUnique({ where: { slug }, include });
    if (!row) throw new NotFoundException('Car not found');
    return toCar(row);
  }
}
